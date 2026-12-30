// Edit the original interpretations here without changing the card IDs.
// Each orientation stores a theme for spread summaries and a short card reading.
const TAROT_MEANINGS = {
  "fool": {
    upright: { theme: "好奇与启程", text: "带着好奇迈出第一步，给未知留一点空间。" },
    reversed: { theme: "冲动或迟疑", text: "看看自己是走得太急，还是因为怕犯错一直没走。" },
  },
  "magician": {
    upright: { theme: "运用资源", text: "把手边的资源用起来。选一个灵感开始做。" },
    reversed: { theme: "思路分散", text: "想法有点分散。先只做一件能推进的小事。" },
  },
  "high-priestess": {
    upright: { theme: "内在觉察", text: "给问题一点安静。留意那些尚未说出口的感受。" },
    reversed: { theme: "直觉被盖住", text: "外界声音太多时，先分清自己的感受和别人的期待。" },
  },
  "empress": {
    upright: { theme: "滋养与创造", text: "给正在成长的事物足够的时间、照料和空间。" },
    reversed: { theme: "照料失衡", text: "留意给出去的心力。也给自己补一些回来。" },
  },
  "emperor": {
    upright: { theme: "稳定的边界", text: "定清规则和责任，给事情搭一个能站稳的结构。" },
    reversed: { theme: "控制过度", text: "检查哪些规则仍有用，哪些只是在维持控制感。" },
  },
  "hierophant": {
    upright: { theme: "共同的规则", text: "看看已有经验、老师或群体的做法能帮上哪里。" },
    reversed: { theme: "重新看待惯例", text: "问问自己，哪一条惯例还适合现在的处境。" },
  },
  "lovers": {
    upright: { theme: "联结与选择", text: "看看这个选择与自己的价值是否一致，也听听彼此需要什么。" },
    reversed: { theme: "价值或关系失衡", text: "如果彼此期待不同，先把真正重视的事说清楚。" },
  },
  "chariot": {
    upright: { theme: "集中方向", text: "把分散的力气聚到一个清楚的方向，稳住节奏。" },
    reversed: { theme: "方向拉扯", text: "越着急越容易被拉向两边。先确定优先往哪走。" },
  },
  "strength": {
    upright: { theme: "温柔的勇气", text: "先稳住自己，再温柔而坚定地靠近困难。" },
    reversed: { theme: "恢复信心", text: "先把力度放轻，给自己留一点恢复信心的空间。" },
  },
  "hermit": {
    upright: { theme: "安静找方向", text: "独处片刻，从喧闹里退开，想想自己愿意往哪走。" },
    reversed: { theme: "独处太久", text: "如果独处成了隔离，可以试着向信任的人求助。" },
  },
  "wheel-of-fortune": {
    upright: { theme: "周期的转变", text: "局面正在转动。留心可以顺势调整的地方。" },
    reversed: { theme: "反复的模式", text: "留意什么一再重演，把注意力放回能调整的那一环。" },
  },
  "justice": {
    upright: { theme: "公平权衡", text: "把事实和感受都放上天平，再想想每个选择的后果。" },
    reversed: { theme: "漏看的事实", text: "看看天平上少了哪一边。补齐事实再判断。" },
  },
  "hanged-man": {
    upright: { theme: "暂停与换视角", text: "暂时停一停，试试从另一个角度看这个局面。" },
    reversed: { theme: "迟迟放不下", text: "分清是在有意等待，还是怕放下原来投入的东西。" },
  },
  "death": {
    upright: { theme: "结束与转变", text: "承认一个阶段已经结束，为接下来的变化腾一点位置。" },
    reversed: { theme: "留恋旧阶段", text: "看看自己最想保住什么，再决定有哪些东西可以告别。" },
  },
  "temperance": {
    upright: { theme: "调配与平衡", text: "把两种需求慢慢调匀，找到能够持续的节奏。" },
    reversed: { theme: "节奏失衡", text: "先检视哪里投入太多或太急，再慢一点调回平衡。" },
  },
  "devil": {
    upright: { theme: "看见束缚", text: "注意哪种欲望或习惯正在替你作决定。" },
    reversed: { theme: "松开依赖", text: "找一件能松动束缚的小事，先把一部分主动权拿回来。" },
  },
  "tower": {
    upright: { theme: "旧结构松动", text: "先照料眼前最重要的事，等局面稳定再重建。" },
    reversed: { theme: "推迟面对裂缝", text: "已有的裂缝值得早看一眼。可以从一处能修的地方开始。" },
  },
  "star": {
    upright: { theme: "希望和补给", text: "给自己一点补给，也看看哪些小迹象值得继续相信。" },
    reversed: { theme: "信心暂时减弱", text: "先找回一个看得见的小支点，不急着确定长远方向。" },
  },
  "moon": {
    upright: { theme: "模糊与不安", text: "在信息不全时先慢一点，把感受到的和知道的分开。" },
    reversed: { theme: "迷雾开始散开", text: "模糊的感受逐渐有名字了。再核实一件关键事实。" },
  },
  "sun": {
    upright: { theme: "清晰与喜悦", text: "看见真实的进展，也允许自己享受一件简单的好事。" },
    reversed: { theme: "被遮住的喜悦", text: "也许进展比预期小。把已经做到的地方看清楚。" },
  },
  "judgement": {
    upright: { theme: "回顾与回应", text: "回头看学到了什么，再决定如何回应现在的新阶段。" },
    reversed: { theme: "自我苛责", text: "把回顾从责备改成梳理，给下一步留下余地。" },
  },
  "world": {
    upright: { theme: "完成与整合", text: "看清自己走完了哪些环节，收下这段经历带来的成果。" },
    reversed: { theme: "尚待收尾", text: "找出最后那一环，想想做到什么程度就可以结束。" },
  },

  "wands-ace": {
    upright: { theme: "灵感的火种", text: "记下刚出现的想法，用一个小动作试试它。" },
    reversed: { theme: "热情未落地", text: "想做的事很多时，先挑一个可以马上验证的点。" },
  },
  "wands-two": {
    upright: { theme: "计划与方向", text: "看看手里已有的选择，为下一步定个大致方向。" },
    reversed: { theme: "迟疑或范围太窄", text: "如果一直在熟悉的地方打转，可以先去了解一个新选项。" },
  },
  "wands-three": {
    upright: { theme: "拓展与等待", text: "已经迈出一步。观察远处的回应，为下一段留出余地。" },
    reversed: { theme: "延迟与视野受限", text: "等待时重新看一眼原来的预期，准备一个备用路径。" },
  },
  "wands-four": {
    upright: { theme: "阶段庆祝", text: "给已有的稳定与进展留一个可以庆祝的时刻。" },
    reversed: { theme: "归属感松动", text: "留意哪一块基础还临时，先让它可靠一点。" },
  },
  "wands-five": {
    upright: { theme: "摩擦与试炼", text: "不同的意见在碰撞。看看哪些差异能帮助事情变好。" },
    reversed: { theme: "回避冲突", text: "暂时压下去的分歧仍在，可以先谈最容易达成共识的点。" },
  },
  "wands-six": {
    upright: { theme: "认可与进展", text: "收下已经得到的认可，也记得是谁一路帮了忙。" },
    reversed: { theme: "过度在意认可", text: "如果外界反应不如预期，也看看自己确实完成了什么。" },
  },
  "wands-seven": {
    upright: { theme: "守住立场", text: "辨清真正值得坚持的东西，把力气留给那一处。" },
    reversed: { theme: "防守过度", text: "坚持得太累时，挑出最重要的边界，其他地方适当让一点。" },
  },
  "wands-eight": {
    upright: { theme: "进展加速", text: "事情正在加快。辨清方向，再接住眼前的机会。" },
    reversed: { theme: "重新掌握节奏", text: "消息或进度有些乱。慢一点，把下一步排清楚。" },
  },
  "wands-nine": {
    upright: { theme: "韧性与警觉", text: "保护自己已经建立的东西，也留一点体力给最后一段。" },
    reversed: { theme: "防线耗尽", text: "留意持续戒备已经花掉多少力气，给自己一个能休息的点。" },
  },
  "wands-ten": {
    upright: { theme: "承担太多", text: "看看手上的责任，想清楚哪些今天真的需要你来扛。" },
    reversed: { theme: "放下部分负担", text: "试着分担、延后或放掉一件事，给必要的工作让出空间。" },
  },
  "wands-page": {
    upright: { theme: "好奇与尝试", text: "跟着新鲜感试一小步，看看它愿不愿意继续长大。" },
    reversed: { theme: "热情不稳定", text: "给新想法一个很小的期限，用实际反馈检验热度。" },
  },
  "wands-knight": {
    upright: { theme: "行动的冲劲", text: "抓住有动力的时刻推进，同时留意路上的变化。" },
    reversed: { theme: "动能忽冷忽热", text: "把冲动放慢半拍，给最想做的事定一个能维持的节奏。" },
  },
  "wands-queen": {
    upright: { theme: "自信与热情", text: "让自己的热情自然被看见，也给身边的人留位置。" },
    reversed: { theme: "受外界影响", text: "把注意力从别人怎么看，转回自己真心喜欢什么。" },
  },
  "wands-king": {
    upright: { theme: "愿景与带领", text: "先讲清楚要去哪里，再让大家有空间发挥自己的办法。" },
    reversed: { theme: "急躁地指挥", text: "看看别人是否清楚目标，也有没有参与决定的余地。" },
  },

  "cups-ace": {
    upright: { theme: "情绪的开启", text: "允许一种新感受出现，给它一个安全的表达方式。" },
    reversed: { theme: "情感难表达", text: "先照料自己，不妨给还说不清的感受一个名字。" },
  },
  "cups-two": {
    upright: { theme: "互惠与联结", text: "相互听见，看看双方都愿意给出和接住什么。" },
    reversed: { theme: "期待不匹配", text: "把各自的期待说清楚，留意哪一边一直在迁就。" },
  },
  "cups-three": {
    upright: { theme: "友谊和分享", text: "有值得一起开心的事。跟让你放松的人分享一会儿。" },
    reversed: { theme: "社交过量或疏离", text: "感受一下自己此刻更需要联系，还是一段安静的时间。" },
  },
  "cups-four": {
    upright: { theme: "倦怠与停顿", text: "给自己一点空档，也看看哪里还有没留意的东西。" },
    reversed: { theme: "重新投入", text: "兴趣正在恢复。挑一个轻松的选项重新开始。" },
  },
  "cups-five": {
    upright: { theme: "看见失落", text: "允许自己为已经失去的东西难过，也看看还有什么在身边。" },
    reversed: { theme: "重新发现支持", text: "把注意力慢慢转回仍能接得住你的东西。" },
  },
  "cups-six": {
    upright: { theme: "回忆与善意", text: "从一段温暖回忆里找回需要的善意，把它带到今天。" },
    reversed: { theme: "留在过去", text: "分清哪些回忆能帮到现在，哪些只让你停在原地。" },
  },
  "cups-seven": {
    upright: { theme: "想象与选项", text: "试着把每个想法写下来，再辨认哪些真正可行。" },
    reversed: { theme: "选择过载", text: "给选项立一条简单标准，先划掉不符合的几个。" },
  },
  "cups-eight": {
    upright: { theme: "离开旧处境", text: "承认曾经重要的东西可能不再适合，看看哪里值得继续走。" },
    reversed: { theme: "想走又回头", text: "先想清楚自己留下的原因，找到选择所需的那一点确定。" },
  },
  "cups-nine": {
    upright: { theme: "个人的满足", text: "留心什么真的让你满足，好好享受它带来的片刻。" },
    reversed: { theme: "满足感落空", text: "看看是愿望变了，还是刚得到的东西与你实际需要不符。" },
  },
  "cups-ten": {
    upright: { theme: "共同的归属", text: "和重要的人确认什么让彼此有归属感，再一起照料它。" },
    reversed: { theme: "期待有落差", text: "比起维持表面的和谐，可以先听见各自真实的期待。" },
  },
  "cups-page": {
    upright: { theme: "情感上的好奇", text: "给一条温柔的消息或不寻常的感受一点回应。" },
    reversed: { theme: "表达受阻", text: "先用自己舒服的方式写下想说的话，再决定要不要讲出来。" },
  },
  "cups-knight": {
    upright: { theme: "带着诚意靠近", text: "真诚表达邀请或关心，也给对方留下回应的余地。" },
    reversed: { theme: "把关系理想化", text: "区分自己想象的情节和眼前发生的事，再决定走多近。" },
  },
  "cups-queen": {
    upright: { theme: "照料感受", text: "给感受留一点空间。照顾别人时，也听听自己。" },
    reversed: { theme: "情绪边界", text: "别人的情绪压过了自己的感受。先给自己一点空间。" },
  },
  "cups-king": {
    upright: { theme: "稳住情绪", text: "承认自己的感受，再选择一个稳妥的回应方式。" },
    reversed: { theme: "被情绪牵动", text: "先让情绪缓一缓，然后再处理手上的决定。" },
  },

  "swords-ace": {
    upright: { theme: "清晰的判断", text: "把问题说成一句清楚的话，用事实检验眼前的想法。" },
    reversed: { theme: "想法混乱", text: "先整理信息，再开口下结论，给自己留一点核实的时间。" },
  },
  "swords-two": {
    upright: { theme: "权衡中的僵局", text: "看看僵持的两边分别怕失去什么，再找缺的那条信息。" },
    reversed: { theme: "僵局松动", text: "要做的决定逐渐浮出来了。先从能确认的一个事实着手。" },
  },
  "swords-three": {
    upright: { theme: "承认难过", text: "难过值得被承认。试着说清到底是哪件事刺痛了你。" },
    reversed: { theme: "慢慢复原", text: "伤心可能还会回来。留一点时间，让自己慢慢缓过来。" },
  },
  "swords-four": {
    upright: { theme: "停下来恢复", text: "把任务放一放，给身体和思绪一段真正的休息。" },
    reversed: { theme: "休息不足", text: "分清自己已经准备好了，还是只是急着回到忙碌里。" },
  },
  "swords-five": {
    upright: { theme: "赢的代价", text: "问问自己，继续争下去的代价是否比这个结果更大。" },
    reversed: { theme: "修复余下的冲突", text: "如果争执还留着尾巴，可以先说清一件愿意修复的事。" },
  },
  "swords-six": {
    upright: { theme: "渡过困难", text: "允许过渡慢一点，把必要的东西带上，走向更平静的地方。" },
    reversed: { theme: "旧包袱", text: "留意你还带着哪部分旧压力，试着先卸下一件。" },
  },
  "swords-seven": {
    upright: { theme: "策略与抽身", text: "想想哪些行动需要谨慎，也看看是否有该说明的事情。" },
    reversed: { theme: "重新坦诚", text: "如果回避已经让问题复杂，找一个稳妥的方式把事实说清。" },
  },
  "swords-eight": {
    upright: { theme: "感到受限", text: "分开实际的限制和自己设下的限制，看看哪里能稍微移动。" },
    reversed: { theme: "看见出口", text: "先验证一个以前以为不能做的小动作，看看边界在哪里。" },
  },
  "swords-nine": {
    upright: { theme: "忧虑和反刍", text: "把反复想的事写下来，选一件白天可以处理的问题。" },
    reversed: { theme: "忧虑开始松动", text: "让一个可信的人听你说说，给忧虑一个不只在心里转的出口。" },
  },
  "swords-ten": {
    upright: { theme: "一个阶段的终点", text: "有些事已经走到了终点。先保护精力，再考虑如何往前。" },
    reversed: { theme: "开始缓过来", text: "恢复可能很小，但值得被看见。顺着一件能做的事继续。" },
  },
  "swords-page": {
    upright: { theme: "好奇与查证", text: "保持好奇，亲自查清一个让你困惑的细节。" },
    reversed: { theme: "信息未经核实", text: "在转述或行动前，先问问这个消息来自哪里。" },
  },
  "swords-knight": {
    upright: { theme: "迅速而直接", text: "明确要解决的问题，给行动对准一个方向。" },
    reversed: { theme: "急于推进", text: "给自己和别人一点反应时间，先核对行动的后果。" },
  },
  "swords-queen": {
    upright: { theme: "表达清晰边界", text: "直接说出需要与限度，同时留一点空间听完对方。" },
    reversed: { theme: "保护过度", text: "留意话锋是在说清边界，还是把可能的交流也挡了出去。" },
  },
  "swords-king": {
    upright: { theme: "原则与判断", text: "用明确一致的标准权衡事实，并说明你的依据。" },
    reversed: { theme: "权威压过事实", text: "检查自己有没有因为立场强，就忽略了新的证据。" },
  },

  "pentacles-ace": {
    upright: { theme: "实际的机会", text: "留意手边可以用起来的资源，做一件看得见的准备。" },
    reversed: { theme: "基础仍不稳", text: "检查时间、材料和成本，再决定要不要启动。" },
  },
  "pentacles-two": {
    upright: { theme: "调配多项需求", text: "有几件事正同时需要你。调整一下优先级和节奏。" },
    reversed: { theme: "负担过多", text: "挑出一件可以延后、交出去或先暂停的事。" },
  },
  "pentacles-three": {
    upright: { theme: "合作与手艺", text: "把想达到的效果说清楚，再发挥彼此的长处。" },
    reversed: { theme: "合作缺少对齐", text: "检查每个人是否理解了分工，有没有缺少一次具体反馈。" },
  },
  "pentacles-four": {
    upright: { theme: "守住资源", text: "看一看什么让你有安全感，给重要的资源设好边界。" },
    reversed: { theme: "抓得太紧", text: "看看紧紧守住的东西是否仍有用，哪里可以稍微松手。" },
  },
  "pentacles-five": {
    upright: { theme: "匮乏与支持", text: "压力值得被正视；找找有没有能借力或求助的地方。" },
    reversed: { theme: "找到一点援手", text: "即使条件改善得很小，也可以先接住已经出现的支持。" },
  },
  "pentacles-six": {
    upright: { theme: "给予和接受", text: "确认交换是否让双方都舒适，也允许自己接收帮助。" },
    reversed: { theme: "交换失衡", text: "问清楚帮助附带了什么期待，避免独自承担隐形的代价。" },
  },
  "pentacles-seven": {
    upright: { theme: "检视积累", text: "停一下检查投入和回报，再决定要不要继续浇水。" },
    reversed: { theme: "急于看到回报", text: "把着急和实际成效分开，看看是否需要调整投入。" },
  },
  "pentacles-eight": {
    upright: { theme: "专心打磨", text: "手艺从反复打磨中长出来。今天先做好一个细节。" },
    reversed: { theme: "调整练习方法", text: "重复未必带来进步。换一个练法，或给自己一个停点。" },
  },
  "pentacles-nine": {
    upright: { theme: "独立与积累", text: "好好享受自己积累出的空间和掌控感。" },
    reversed: { theme: "安稳背后的代价", text: "看看维持眼前生活花去了多少力气，有没有必须的取舍。" },
  },
  "pentacles-ten": {
    upright: { theme: "长期与传承", text: "留意一个选择会怎样影响之后的人和共同的资源。" },
    reversed: { theme: "共同期待摩擦", text: "把自己的目标与家庭或群体的期待分开，再谈哪里可以协调。" },
  },
  "pentacles-page": {
    upright: { theme: "实践学习", text: "挑一个容易上手的小练习，把想学的东西变成动作。" },
    reversed: { theme: "起步拖延", text: "把目标拆得再小一些，定下第一个能够完成的动作。" },
  },
  "pentacles-knight": {
    upright: { theme: "稳步执行", text: "用可持续的速度完成眼前的责任，普通一步也算进度。" },
    reversed: { theme: "节奏停滞", text: "看看哪里是可靠的常规，哪里只是因为习惯才一直重复。" },
  },
  "pentacles-queen": {
    upright: { theme: "务实的照料", text: "照顾好吃、睡、用钱和生活安排这些具体需求。" },
    reversed: { theme: "忽略自己的资源", text: "问问自己的时间与精力还剩多少，然后再答应下一件事。" },
  },
  "pentacles-king": {
    upright: { theme: "稳妥经营", text: "让存量、经验和长期计划支持一个可以持续的结果。" },
    reversed: { theme: "用资源控制", text: "检查对资源的掌握是在提供稳定，还是在收窄别人的空间。" },
  },
};
