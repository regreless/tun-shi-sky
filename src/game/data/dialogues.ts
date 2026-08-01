import type { DialogueLine } from "./dialogueTypes";

const line = (speaker: string, text: string): DialogueLine => ({ speaker, text });

export const dialogues = {
  villagerRumorNorth: [
    line("北路乡民", "听说巨鹿那边已经反了，贼众皆裹黄巾，自称替天行道。"),
    line("北路乡民", "一路劫粮裹众，苦的还不是百姓。"),
  ],
  villagerFamilyWorry: [
    line("村妇", "我只盼这场祸事不要烧到楼桑，家中孩子还小，经不起折腾。"),
    line("村妇", "若官兵再不来，只怕人人都得自己寻活路了。"),
  ],
  villagerYoungMan: [
    line("年轻乡民", "若贼兵真逼到村口，总不能坐以待毙。"),
    line("年轻乡民", "只是村里虽有血气男儿，却少一个能领头的人。"),
  ],
  elderSceneOneRepeat: [
    line("长者", "屋中议论未歇，你若准备好了，便进来听我细说。"),
    line("长者", "再次与我交谈，即可进入第二场“长者告急”。"),
  ],
  elderSceneTwoRepeat: [
    line("长者", "该说的我都说了，眼下最要紧的是去张飞庄前走一遭。"),
    line("长者", "第二场已经完成，下一场再正式进入“张飞庄前街”。"),
  ],
  elderSceneThreeRepeat: [
    line("长者", "你既已见过张飞，其人豪勇，可托大事。"),
    line("长者", "村口那边已有黄巾哨兵出没，你先去村口查看骚乱。"),
  ],
  // ── 第一章后半：桃园结义前 ──
  elderPeachHint: [
    line("长者", "村外桃园正当花开，正是盟誓的好去处。"),
    line("长者", "出村口往村后走，桃园便在眼前。"),
  ],
  elderRecruitHint: [
    line("长者", "结义已毕，当聚乡勇。张飞庄前已有青壮等候，去召集他们吧。"),
  ],
  elderScoutHint: [
    line("长者", "黄巾乡党头目正率众逼近村外，三兄弟此去当同心破敌。"),
  ],
  zhangfeiRecruitChapterOne: [
    line("张飞", "大哥放心！庄中青壮闻得结义之事，皆愿相随。"),
    line("张飞", "已聚得五百乡勇，只等大哥一声号令，便出村讨贼！"),
  ],
  elderFirstMeeting: [
    line("长者", "玄德，你总算回来了，村里都在传黄巾将至。"),
    line("长者", "乡民不知如何自保，村口那边更有流民骚动。"),
    line("长者", "你先去村口看看，莫让乱子先在楼桑起了。"),
  ],
  elderRepeatBeforeBattle: [
    line("长者", "村口那边最要紧，先去看看究竟出了什么事。"),
    line("长者", "若只是小股黄巾流寇，也不可轻慢。"),
  ],
  exitLocked: [line("村民", "外面乱得很，你还是先去问问长者吧。")],
  elderAfterBattle: [
    line("长者", "好，你先稳住了村口，乡亲们总算能喘口气。"),
    line("长者", "看来黄巾乱势已近在眼前，我们得尽快整备人手。"),
  ],
  elderAfterReport: [
    line("长者", "这一回只是前哨，真正的大乱还在后面。"),
    line("长者", "先把这一段记下，后面再议如何结义起兵。"),
  ],
  // ── 第二章：乡勇初成 ──
  chapterTwoIntro: [
    line("长者", "你与云长、翼德既已同心，眼下最要紧的，是把乡勇聚起来。"),
    line("长者", "张飞已放出话来，愿变卖庄产助军。你先去他庄前走一遭。"),
  ],
  zhangfeiRecruitOpen: [
    line("张飞", "玄德来得正好！俺已把庄产变卖，购得马匹铁器。"),
    line("张飞", "只要乡里青壮肯跟，俺张飞这条命就交给讨贼大业了！"),
    line("张飞", "你去寻中山双商问问，他们愿出钱粮资助义军。"),
  ],
  zhangfeiRecruitRepeat: [
    line("张飞", "庄里青壮已经聚了不少，还差兵器和钱粮。"),
    line("张飞", "中山双商那边，你去长者处打听消息。"),
  ],
  merchantFunding: [
    line("长者", "好事！中山大商张世平、苏双路经此地，愿赠良马五十匹。"),
    line("长者", "另赠金银五百两、镔铁一千斤，助你等打造兵器。"),
    line("长者", "先去村中把青壮乡勇召集起来吧。"),
  ],
  recruitMilitia: [
    line("年轻乡民", "玄德公！我等早就盼着有人领头。"),
    line("年轻乡民", "算我一个！我这就去招呼庄里的兄弟们。"),
  ],
  recruitMilitiaRepeat: [
    line("年轻乡民", "庄里青壮都在等你发话，聚起来便有五百之众。"),
  ],
  forgeArms: [
    line("北路乡民", "铁匠铺那边已经开炉了，镔铁正打成刀枪。"),
    line("北路乡民", "关二爷亲自督造，说是每件兵器都要过他的手。"),
  ],
  forgeArmsRepeat: [
    line("北路乡民", "兵器打得差不多了，你去村口道看看，乡勇们正在操练。"),
  ],
  sparringHint: [
    line("提示", "村口道上有乡勇教头在操练，可与他一试身手。"),
  ],
  readyMarch: [
    line("长者", "好！乡勇五百、兵器齐备、马匹钱粮皆有着落。"),
    line("长者", "涿郡应募文书已到，明日便引兵去涿郡应募，讨贼立功。"),
    line("长者", "这一章“乡勇初成”便算圆满了。下一章《涿郡试锋》，待续。"),
  ],
  villagerFarewell: [
    line("村妇", "听说玄德公要带乡勇出征了，我赶着做了些干粮。"),
    line("村妇", "只盼你们平平安安，早日扫平黄巾回来。"),
  ],
  chapterTwoExitHint: [
    line("提示", "村口道外暂时无事，先把村中募兵诸事办妥。"),
  ],
} as const satisfies Record<string, readonly DialogueLine[]>;
