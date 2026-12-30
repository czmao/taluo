const GitBackup = (() => {
  const repository = "czmao/taluo";
  const branch = "taluo-backup";
  const path = "backups/admin.jsonl";
  const apiUrl = `https://api.github.com/repos/${repository}`;
  const fileEndpoint = `/contents/${path}`;
  const branchEndpoint = `/git/ref/heads/${branch}`;
  const format = "taluo-encrypted-v1";
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const additionalData = encoder.encode(`${format}:${repository}:${branch}:${path}`);
  const tokenContext = encoder.encode(`${format}:remembered-token:${repository}`);

  function base64(bytes) {
    const parts = [];
    for (let start = 0; start < bytes.length; start += 0x6000) {
      parts.push(btoa(String.fromCharCode(...bytes.subarray(start, start + 0x6000))));
    }
    return parts.join("");
  }

  function fromBase64(value) {
    return Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
  }

  async function keyForSalt(credentials, salt) {
    if (credentials.key) {
      if (base64(credentials.salt) !== base64(salt)) {
        throw new Error("远端备份的加密配置有变化，请重新填写密码和令牌备份一次");
      }
      return credentials.key;
    }
    const key = await crypto.subtle.importKey(
      "raw", encoder.encode(credentials.password), "PBKDF2", false, ["deriveKey"]
    );
    return crypto.subtle.deriveKey(
      { name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000 },
      key, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]
    );
  }

  async function seal(data, key, salt) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ciphertext = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv, additionalData }, key, encoder.encode(JSON.stringify(data))
    );
    const envelope = { format, salt: base64(salt), iv: base64(iv), data: base64(new Uint8Array(ciphertext)) };
    return base64(encoder.encode(JSON.stringify(envelope) + "\n"));
  }

  async function unseal(text, credentials) {
    let salt, iv, ciphertext;
    try {
      const envelope = JSON.parse(text);
      if (envelope.format !== format) throw new Error();
      salt = fromBase64(envelope.salt);
      iv = fromBase64(envelope.iv);
      ciphertext = fromBase64(envelope.data);
      if (salt.length !== 16 || iv.length !== 12 || ciphertext.length < 16) throw new Error();
    } catch {
      throw new Error("GitHub 备份文件格式无效");
    }
    const key = await keyForSalt(credentials, salt);
    let data;
    try {
      data = await crypto.subtle.decrypt({ name: "AES-GCM", iv, additionalData }, key, ciphertext);
    } catch {
      throw new Error("备份密码不正确，或文件已损坏");
    }
    try {
      return { data: JSON.parse(decoder.decode(data)), key, salt };
    } catch {
      throw new Error("备份数据格式无效");
    }
  }

  async function credentialsForPassword(password, useRemembered) {
    if (!globalThis.crypto?.subtle) throw new Error("请通过 HTTPS 或本地预览使用 GitHub 备份");
    if (password.trim()) return { password };
    const saved = useRemembered ? await readCredentials() : undefined;
    if (!saved?.key) throw new Error("请输入备份密码");
    return saved;
  }

  async function deviceSettings(mode, action) {
    const db = await new Promise((resolve, reject) => {
      const open = indexedDB.open("taluo_backup_device_v1", 1);
      open.onupgradeneeded = () => open.result.createObjectStore("settings");
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction("settings", mode);
        const request = action(tx.objectStore("settings"));
        tx.oncomplete = () => resolve(request.result);
        tx.onabort = () => reject(tx.error);
      });
    } finally {
      db.close();
    }
  }

  async function rememberCredentials(key, salt, token) {
    try {
      if (!token) {
        await deviceSettings("readwrite", (store) => {
          const existing = store.get("credentials");
          existing.onsuccess = () => store.put({ ...existing.result, key, salt }, "credentials");
          return existing;
        });
        return true;
      }
      const tokenKey = await crypto.subtle.generateKey(
        { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]
      );
      const tokenIv = crypto.getRandomValues(new Uint8Array(12));
      const encryptedToken = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv: tokenIv, additionalData: tokenContext }, tokenKey, encoder.encode(token)
      );
      await deviceSettings("readwrite", (store) => store.put(
        { key, salt, tokenKey, tokenIv, encryptedToken }, "credentials"
      ));
      return true;
    } catch {
      return false;
    }
  }

  async function request(endpoint, token, { method = "GET", body, accept = "application/vnd.github+json" } = {}) {
    const headers = { Accept: accept, "X-GitHub-Api-Version": "2022-11-28" };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body) headers["Content-Type"] = "application/json";
    try {
      return await fetch(apiUrl + endpoint, {
        method,
        headers,
        body: body && JSON.stringify(body),
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(20000),
      });
    } catch {
      throw new Error("连接 GitHub 失败，请检查网络后重试");
    }
  }

  function check(response) {
    if (response.ok) return response;
    if (response.status === 401) throw new Error("GitHub 令牌无效或已过期");
    if (response.status === 403 && response.headers.get("x-ratelimit-remaining") === "0") {
      throw new Error("GitHub 请求已达上限，请稍后重试");
    }
    if (response.status === 403 || response.status === 404) {
      throw new Error("GitHub 拒绝访问，请检查令牌的仓库和 Contents 权限");
    }
    throw new Error(`GitHub 请求失败（${response.status}）`);
  }

  async function findBackup(token) {
    const response = await request(`${fileEndpoint}?ref=${branch}`, token, {
      accept: "application/vnd.github.object+json",
    });
    if (response.status === 404) return null;
    const file = await check(response).json();
    if (file.type !== "file" || !file.sha) throw new Error("备份路径上已有其他内容");
    return file;
  }

  async function readBackup(file, credentials, token) {
    if (file.encoding === "base64" && file.content) {
      return unseal(decoder.decode(fromBase64(file.content)), credentials);
    }
    const response = await request(`/git/blobs/${encodeURIComponent(file.sha)}`, token, {
      accept: "application/vnd.github.raw+json",
    });
    return unseal(await check(response).text(), credentials);
  }

  async function ensureBranch(token) {
    const current = await request(branchEndpoint, token);
    if (current.status !== 404) {
      check(current);
      return;
    }
    const repo = await check(await request("", token)).json();
    const base = await check(await request(`/git/ref/heads/${encodeURIComponent(repo.default_branch)}`, token)).json();
    const created = await request("/git/refs", token, {
      method: "POST",
      body: { ref: `refs/heads/${branch}`, sha: base.object.sha },
    });
    if ((created.status === 409 || created.status === 422) && (await request(branchEndpoint, token)).ok) return;
    check(created);
  }

  async function upload(credentials, token, buildSnapshot) {
    let previous = await findBackup(token);
    for (let attempt = 0; attempt < 3; attempt++) {
      if (!previous && credentials.password && [...credentials.password].length < 16) {
        throw new Error("首次备份请使用至少 16 个字符的密码");
      }
      const remote = previous ? await readBackup(previous, credentials, token) : null;
      const salt = remote?.salt ?? credentials.salt ?? crypto.getRandomValues(new Uint8Array(16));
      const key = remote?.key ?? await keyForSalt(credentials, salt);
      const snapshot = buildSnapshot(remote?.data ?? null);
      if (remote && snapshot === null) {
        return { count: remote.data.entries.length, key, salt, uploaded: false };
      }
      const content = await seal(snapshot, key, salt);
      if (!previous) await ensureBranch(token);
      const result = await request(fileEndpoint, token, {
        method: "PUT",
        body: { branch, message: "Update taluo backup", content, sha: previous?.sha },
      });
      if (result.ok) return { count: snapshot.entries.length, key, salt, uploaded: true };
      if (result.status !== 409 && result.status !== 422) check(result);
      const latest = await findBackup(token);
      if (latest?.sha === previous?.sha) check(result);
      previous = latest;
    }
    throw new Error("其他设备正在更新备份，请稍后重试");
  }

  function readCredentials() {
    if (!globalThis.indexedDB || !globalThis.crypto?.subtle) return Promise.resolve(undefined);
    return deviceSettings("readonly", (store) => store.get("credentials"));
  }

  async function rememberedToken(credentials) {
    if (!credentials?.encryptedToken) return "";
    const { tokenKey, tokenIv, encryptedToken } = credentials;
    const data = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: tokenIv, additionalData: tokenContext }, tokenKey, encryptedToken
    );
    return decoder.decode(data);
  }

  return {
    destination: { repository, branch, path },
    async save(password, token, buildSnapshot, remember) {
      const credentials = await credentialsForPassword(password, remember);
      const authToken = token || (remember && await rememberedToken(
        credentials.key ? credentials : await readCredentials()
      ));
      if (!authToken) throw new Error("备份到 GitHub 需要有 Contents 写入权限的令牌");
      const { count, key, salt, uploaded } = await upload(credentials, authToken, buildSnapshot);
      const remembered = remember && await rememberCredentials(key, salt, token);
      return { count, uploaded, remembered };
    },
    async saveAutomatically(buildSnapshot) {
      const credentials = await readCredentials();
      const token = await rememberedToken(credentials);
      if (!token) return null;
      const { count, uploaded } = await upload(credentials, token, buildSnapshot);
      return { count, uploaded };
    },
    async deviceState() {
      const saved = await readCredentials();
      return { password: Boolean(saved?.key), token: Boolean(saved?.encryptedToken) };
    },
    async forgetAutoBackup() {
      if (!globalThis.indexedDB) return;
      await deviceSettings("readwrite", (store) => store.delete("credentials"));
    },
    async load(password, token, remember) {
      const credentials = await credentialsForPassword(password, remember);
      const file = await findBackup(token);
      if (!file) throw new Error("固定位置还没有备份，请先备份一次");
      const { data, key, salt } = await readBackup(file, credentials, token);
      const remembered = remember && (
        (Boolean(credentials.key) && !token) || await rememberCredentials(key, salt, token)
      );
      return { data, remembered };
    },
  };
})();
