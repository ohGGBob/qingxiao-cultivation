import { Rewards } from './items'
export const questName='青岚山异动'
export const mainStory=[
  {heading:'松风传讯',goal:'与顾长老交谈',text:'子时，照心湖的水向山巅倒流。顾长老让你带上霁月剑，到演武场外听令。'},
  {heading:'凝露寻踪',goal:'在青竹谷采集三株凝露草',text:'药叶会留下泉水逆流的痕迹。从山门外取西侧小径，在竹荫里寻找青绿色的光。收集后可以放心用来炼丹。'},
  {heading:'兽迹初现',goal:'击败一只青纹狼',text:'三片叶子的露珠同时指向上游。狼群带着遗迹的青纹，若能取下狼牙，便可辨认封印。'},
  {heading:'旧阵有缺',goal:'调查远古遗迹入口的星纹石碑',text:'越过谷中拱桥，沿湖北岸抵达遗迹。走近石碑按 F，查明当年守山人的去向。'},
  {heading:'守陵之誓',goal:'击败裂山妖猿',text:'守陵猿替人承受了百年浊气。击碎它胸前的镇印，便能让山泉重新顺流。红圈收拢时闪避，地波可跳过。'},
  {heading:'山河复静',goal:'返回青岚宗向顾长老汇报',text:'妖核里刻着青岚宗旧徽。带回这枚印记，问顾长老为何宗谱上从未记过守山的名字。'},
  {heading:'雾散见山',goal:'青岚山异动已完成',text:'长老把守陵猿的名字重新写进宗谱。新刻的「长年」二字旁，留了一行空白，等你写下云游的见闻。'}
] as const

export const storyRewards:Rewards[]=[
  {},{xp:18},{xp:12,stones:9},{xp:24,stones:9},{xp:42,stones:19},{},
  {xp:220,stones:126,items:{jadeWind:1,orchid:2,jade:1}}
]
export const mentors={
  elder:{name:'顾长老',rank:'青岚宗 · 守卷长老',x:-1.72,z:112.4,yaw:2.87},
  apothecary:{name:'林清漪',rank:'丹霞阁 · 药师',x:-19.54,z:109.71,yaw:1.81},
  instructor:{name:'周师兄',rank:'演武场 · 授剑弟子',x:10.36,z:124.1,yaw:-1.19}
} as const
export type Mentor=keyof typeof mentors
export const mentorIds=Object.keys(mentors) as Mentor[]
export const teacherLines=[
  '山门外的松针一夜都朝天竖着。我用碗接了一滴泉水，它竟自己爬回了山上。行舟，带上霁月，替我去谷里找三株凝露草。',
  '凝露草喜阴。出山门往左，跟着石径下坡，竹子最密的地方能看见一圈青光。露珠记得水流的方向。',
  '叶尖的露珠都指向狼群。青纹本是宗门守山兽身上的印记。带回一枚狼牙，就能找到旧阵的阵眼。',
  '这牙上有一道缺口，和古迹石碑上的凹痕正好相合。沿湖向北，石阵前的光环下便是碑。那里的故事，欠你一个交代。',
  '那猿名叫长年。它曾同门中先人守泉，后来独自留在阵里。如今镇印腐蚀了它的心智。斩开旧印，它才能走。',
  '是它的镇印。百年前，先人答应每七年便去换它回来。后来山路塌了，我们却把遗忘写成了功德。今日我便去补上它的名字。',
  '新修的宗谱上，它的名字就在我前面。长风心法交给你了。若你去望月台，替我看看那片云海吧。'
]
export const trainingGoal='在演武场使出三式连斩与剑气斩'
export const sideStories=[
  {name:'剑出青岚',brief:'向周师兄请教剑术',text:'在演武场内依次打出普通攻击第三式和剑气斩，向周师兄回报。',reward:{xp:42,stones:22,items:{amulet:1}} as Rewards},
  {name:'药香入谷',brief:'与林清漪谈谈药圃',text:'亲手炼制一炉任意丹药，再向林清漪交付一枚回春丹。',reward:{xp:37,stones:26,items:{lotus:2,mana:1}} as Rewards}
]
