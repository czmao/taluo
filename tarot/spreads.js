// Layout labels and deterministic reading templates.
const TAROT_SPREADS = [
  {
    name: "看发展",
    title: "时间线牌阵",
    positions: ["过去", "现在", "未来趋势"],
    hint: "从先前的影响读到此刻，再看沿着当前方向可能往哪里走。",
    summarize: ([past, present, future]) => `从「${past}」来到现在的「${present}」。如果延续当前方向，可以留意「${future}」这个主题。`,
  },
  {
    name: "找行动",
    title: "现状与行动牌阵",
    positions: ["现状", "障碍", "行动建议"],
    hint: "先看眼前的处境，再找卡住的地方，最后想一个能试的行动。",
    summarize: ([situation, obstacle, action]) => `现在可以从「${situation}」理解处境，看看「${obstacle}」和卡点有什么关系，再从「${action}」里找一个能试的行动。`,
  },
  {
    name: "做取舍",
    title: "两难选择牌阵",
    positions: ["选项 A", "选项 B", "取舍提示"],
    hint: "心里先给两个选项定好 A 和 B。前两张分别看两条路，第三张提示该重视什么。",
    summarize: ([optionA, optionB, advice]) => `看选项 A 时留意「${optionA}」，看选项 B 时留意「${optionB}」。比较两边时，把「${advice}」也算进去。`,
  },
  {
    name: "看关系",
    title: "关系牌阵",
    positions: ["我这一边", "对方这一边", "相处方式"],
    hint: "分别看看两边在关系里的处境，再把第三张用来想彼此怎样相处。",
    summarize: ([self, other, relationship]) => `从「${self}」体会自己这一边，从「${other}」想想对方的处境。相处时，可以观察「${relationship}」会带来什么变化。`,
  },
];
