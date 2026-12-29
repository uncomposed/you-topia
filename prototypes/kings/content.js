// All the words the game deals out.
const PRINCIPLES = {
  fed: "Nobody goes without",
  free: "Nobody is forced",
  share: "Everyone does their share",
  say: "Everyone has an equal say",
  wise: "Those who know best decide",
  equal: "Nobody is above anybody else",
  leave: "Anyone can leave",
  peace: "Keeping the peace comes first",
  own: "We look after our own first",
  speak: "People can say what they think",
};
const BORROW = [
  { name: "More's Utopia, 1516", p: ["fed", "share", "peace"] },
  { name: "Bellamy's Looking Backward, 1888", p: ["fed", "share", "wise"] },
  { name: "Morris's Nowhere, 1890", p: ["free", "fed", "equal"] },
];
// What an era makes true, and what the players are told when it stops being true.
const FACTS = {
  hands: { eras: [0], gone: "Machines do most of the work now." },
  scarce: { eras: [0], gone: "There is enough food now." },
  tend: { eras: [1], gone: "The machines look after themselves now." },
  few: { eras: [1], gone: "There are more than enough machines now." },
  always: { eras: [0, 1, 2], gone: "" },
};
const ERAS = [
  { name: "The Hungry Years", text: "The harvest is small. Every meal takes somebody's work, and there is never quite enough." },
  { name: "The Machine Years", text: "Machines do most of the work, and there is enough food. But there are only a few machines, and people have to look after them." },
  { name: "The Years of Plenty", text: "Nobody's work is needed any more. There is food, room and medicine for anyone who wants them." },
];
// One ruling: its label, the law it becomes, the principles it strains, who loses by it, what they say,
// the fact its practical reason rests on, and that reason.
const o = (label, law, s, foe, says, f, why) => ({ label, law, s: s ? s.split(" ") : [], foe, says, f, why });
const CASES = [
  { id: "work0", era: 0, topic: "work", title: "The man by the river",
    text: "Tomas is strong and healthy, but he hasn't worked since spring. He sits by the river and says thinking is enough. At supper he holds out his bowl.",
    ask: "Does Tomas get supper?", o: [
      o("Yes, the same as everyone", "People who won't work still eat like everyone else.", "share", "the people in the fields", "We work until dark, and he eats the same as us. Why should any of us get up tomorrow?", "scarce", "A hungry man starts stealing"),
      o("Yes, but after everyone who worked", "Those who work eat first. Those who won't get what is left.", "equal fed", "Tomas", "On most nights nothing is left. You are starving me and calling it a line.", "scarce", "There isn't enough supper for everyone"),
      o("No work, no supper", "Anyone who can work and won't gets no supper.", "fed free", "Tomas", "So it's work or starve. How is that different from being forced?", "hands", "We need every pair of hands")] },
  { id: "strangers0", era: 0, topic: "strangers", title: "Eleven people in the rain",
    text: "Eleven strangers arrive at night in the rain. Two of them are babies. If they stay, everyone's soup gets thinner until summer.",
    ask: "Can they stay?", o: [
      o("Yes, all of them", "Strangers in need can stay, even when it costs us.", "own", "the families already here", "My children are hungry now. What do I tell them when the next eleven arrive?", "hands", "More people means more hands for the harvest"),
      o("Tonight only, then they move on", "Strangers get one night's food and shelter, then move on.", "fed", "the strangers", "You know there is no other town within a week's walk. You are sending two babies to die politely.", "scarce", "We don't have enough food for eleven more"),
      o("Yes, if they work twice as hard as we do", "Newcomers earn their place by working twice as hard.", "equal free", "the strangers", "We work twice as hard for the same soup. How long until we are your servants?", "scarce", "They eat food they didn't help to grow")] },
  { id: "harm0", era: 0, topic: "harm", title: "The goat fight",
    text: "Bram broke Odd's arm in a fight about a goat. Odd can't work until autumn, so Odd's family will go short. Bram says the goat was his.",
    ask: "What happens to Bram?", o: [
      o("He does Odd's work until the arm heals", "If you hurt someone, you do their work until they heal.", "free", "Bram", "I have my own fields. If I work Odd's too, my family goes hungry for something they didn't do.", "hands", "Odd's work still has to be done"),
      o("He is sent away for good", "Anyone who badly hurts another person is sent away.", "fed", "Bram's children", "He was wrong for one minute. You are taking our father away forever, over a goat.", "scarce", "We can't spare food for people who do harm"),
      o("He is locked up until autumn", "Anyone who badly hurts another person is locked up.", "share leave free", "Odd's family", "Now two men can't work, and we have to feed the one who did it. How does this help us?", "scarce", "People will fight over food if we let this pass")] },
  { id: "voice0", era: 0, topic: "voice", title: "The well",
    text: "Ilse knows more about water than anyone here. She says the new well will make people sick. Everyone else voted to dig it anyway.",
    ask: "Do they dig the well?", o: [
      o("Yes, the vote stands", "A vote is final, even against expert advice.", "wise", "Ilse", "Water doesn't care how you voted. When the first child gets sick, will you hold another vote?", "hands", "Everyone has to dig, so everyone must agree"),
      o("No, Ilse decides", "On hard questions, the person who knows most decides.", "say equal", "everyone who voted", "Today it's a well. Tomorrow she knows best about our houses. Who decides what counts as a hard question?", "hands", "We can't waste weeks digging a bad well"),
      o("Yes, and Ilse must stop scaring people", "Once we have voted, nobody may campaign against it.", "speak wise", "Ilse", "If I'm right and I'm not allowed to say it, how will you ever find out?", "hands", "Arguing costs us working days")] },
  { id: "leave0", era: 0, topic: "leaving", title: "The bone-setter's bag",
    text: "Ruth is the only person here who can set a broken bone. She has packed a bag. She wants to see the ocean, and she may not come back.",
    ask: "Can Ruth go?", o: [
      o("Yes, whenever she likes", "Anyone can leave, however much we need them.", "own share", "Ruth's patients", "We fed her for the ten years she spent learning this. When my son falls off a roof, who comes?", "scarce", "One less person to feed helps us all"),
      o("Yes, once she has trained somebody", "You can leave once someone else can do your job.", "leave free", "Ruth", "Training takes years, and nobody has volunteered. You said yes, but you meant no.", "hands", "Somebody here has to know how to do it"),
      o("No, too many people need her", "People we can't do without may not leave.", "leave free", "Ruth", "So the better I am at helping you, the less free I am. Why would anyone learn anything?", "hands", "We can't spare a single useful person")] },
  { id: "child0", era: 0, topic: "children", title: "Two boys and a loaf",
    text: "Two boys lost their parents this winter. Their aunt wants them, but she can barely feed herself. The couple next door want them too, and have plenty of bread.",
    ask: "Who raises the boys?", o: [
      o("Their aunt", "Children stay with their family, even a poor one.", "fed", "the couple next door", "We have a full table and two empty chairs. You are choosing hunger for them because of a last name.", "hands", "The boys can help her in the fields"),
      o("The couple with bread", "Children go where they will be fed best.", "", "their aunt", "They have lost everyone but me. Is the family with the most bread always the better family?", "scarce", "A hungry winter could kill them"),
      o("The boys choose", "Children who lose their parents choose who raises them.", "wise", "their aunt", "They are six and eight, and they are hungry. You aren't asking them who they love. You are asking who has bread.", "always", "They have to live with the answer, not us")] },

  { id: "work1", era: 1, topic: "work", title: "The tunnels",
    text: "Ten people have to work in the tunnels to keep the machines running. It is hot, loud and dirty. This month nobody volunteered.",
    ask: "Who goes into the tunnels?", o: [
      o("Whoever we can tempt with a bigger share", "The worst jobs earn a bigger share of everything.", "equal", "the people who take the job", "Only people with the least will ever say yes. You've made sure it is always us down there.", "tend", "The machines stop if nobody goes down"),
      o("Everyone takes a turn, like it or not", "Everyone takes a turn at the worst jobs.", "free", "a man who fears closed spaces", "I can't breathe down there. I would do any other job, twice over. Do you drag me in?", "tend", "Everyone uses the machines, so everyone looks after them"),
      o("People who have broken the law", "The worst jobs are done by people who broke the law.", "equal free", "the people being punished", "Now you need ten lawbreakers every month. What happens when there are only six?", "tend", "Someone must do it, and they owe us")] },
  { id: "strangers1", era: 1, topic: "strangers", title: "A hundred new votes",
    text: "A hundred people arrive from a place with no machines. There is enough food for them. But they'd be half the town, and could win any vote.",
    ask: "On what terms do they stay?", o: [
      o("They can vote from the first day", "Newcomers get a full vote from the first day.", "own", "the people already here", "They could vote to switch off machines they have never seen before. We built this place. Do we just hand it over?", "tend", "We need more people to look after the machines"),
      o("They stay, but can't vote for ten years", "Newcomers wait ten years for a vote.", "say equal", "the newcomers", "You will tax us, judge us and send us into the tunnels for ten years, and we can't say a word?", "few", "They don't know how our machines work yet"),
      o("They can visit, but not stay", "Large groups can visit us, but not settle.", "fed", "the newcomers", "You have enough food. You said so. You just don't want to share the decisions.", "few", "There aren't enough machines for twice as many people")] },
  { id: "harm1", era: 1, topic: "harm", title: "The bread machine",
    text: "Vera changed one number in the bread machine, and three hundred people got sick. Nobody died. She says she was bored.",
    ask: "What happens to Vera?", o: [
      o("She says sorry to all three hundred, in person", "People who do harm must face everyone they harmed.", "", "the people who got sick", "I was in bed for a week. She was bored, and she gets three hundred conversations?", "tend", "We need her skills with the machines"),
      o("She may never touch a machine again", "Misuse a machine and you lose the right to use any.", "equal", "Vera", "Everything here is a machine. The door is a machine. You are throwing me out without saying so.", "few", "One broken machine hurts hundreds of people"),
      o("She is locked up", "Anyone who puts many people in danger is locked up.", "free leave", "Vera", "Nobody died, and I didn't mean it. If carelessness is a crime, who here is safe?", "few", "One person can stop bread for everyone")] },
  { id: "voice1", era: 1, topic: "voice", title: "The machine that is right",
    text: "A planning machine guesses the harvest better than the town meeting does. Many people want to let it make every decision about food.",
    ask: "Does the machine decide?", o: [
      o("Yes, it is right more often", "Where a machine decides better, the machine decides.", "say equal", "people who like the meetings", "It decides what we eat, then what we plant, then where we live. When do we get to say stop?", "tend", "Bad guesses waste the machines' time"),
      o("No, it advises and people vote", "Machines may advise. Only people decide.", "wise", "people who want good harvests", "You knew the right answer and voted for the wrong one. Who explains that to the people who go short?", "tend", "People run the machines, not the other way round"),
      o("No, switch it off", "No machine may tell us what we should do.", "wise speak", "people who want good harvests", "It only gave an answer. You are so afraid of losing the argument that you broke the thing that was right.", "few", "We need that machine for other work")] },
  { id: "leave1", era: 1, topic: "leaving", title: "Six machines",
    text: "Nineteen families want to leave and start their own town. They want to take one of our six machines. They helped to build it.",
    ask: "What can they take?", o: [
      o("The machine", "People who leave can take a fair share with them.", "own fed", "the families who stay", "And when the next nineteen families go? By spring we'll have no machines and a lot of goodbyes.", "tend", "Fewer of us means fewer people to look after it"),
      o("Only what they can carry", "Leave if you like, but shared things stay here.", "leave", "the nineteen families", "We built it with our own hands. A door you can only walk through with nothing isn't open.", "few", "We only have six, and we use them all"),
      o("Nothing, because they can't go yet", "Nobody leaves while it would set the rest of us back.", "leave free", "the nineteen families", "It will always set you back. Name the day we can go, or admit that you are keeping us.", "tend", "We need them to look after the machines")] },
  { id: "child1", era: 1, topic: "children", title: "The machine nursery",
    text: "A machine can look after babies all day and all night. The babies seem happy, and the parents finally sleep. Some parents now visit once a week.",
    ask: "Do you allow the nursery?", o: [
      o("Yes, it's up to each parent", "Parents decide who, or what, raises their children.", "wise", "the babies", "Nobody asked us. Some of us see our mother on Sundays. Is that her choice to make, or ours?", "tend", "Parents are needed at the machines"),
      o("Yes, but parents must come every day", "Parents must spend time with their children every day.", "free", "a tired parent", "I work nights. Now I'm a criminal if I sleep through a visit. Who checks, and what will you do to me?", "few", "There aren't enough nursery machines for all day"),
      o("No, close it", "Children must be raised by people, not machines.", "free wise", "the parents", "The babies are happy, and so are we. Who are you protecting, apart from your own idea of a family?", "always", "Children need people who love them")] },

  { id: "work2", era: 2, topic: "work", title: "One day a week",
    text: "Nobody has to do anything, and half the town plays games all day. Some haven't been outside for a year. A group wants one day of work a week for everyone.",
    ask: "Does everyone work one day a week?", o: [
      o("No, their time is their own", "When no work is needed, nobody can be made to do any.", "share", "a worried father", "My son hasn't spoken to a person since March. You call that freedom because it costs you nothing.", "always", "There is nothing that needs doing"),
      o("Yes, everyone", "Everyone works one day a week, needed or not.", "free", "the players", "You want us to dig holes so that you feel better about us. Who is this work for?", "always", "People need to feel useful"),
      o("Only people who want a vote", "You must do some work to have a vote.", "say equal", "the players", "You are selling votes, and the price is pointless work. What about people who can't do it?", "always", "People who take part should decide")] },
  { id: "strangers2", era: 2, topic: "strangers", title: "Happy servants",
    text: "There is room for everyone. A new group wants to join, but they keep servants. The servants say they are happy and don't want it to change.",
    ask: "Can the group join?", o: [
      o("Yes, just as they are", "Newcomers may keep their own ways.", "equal", "a servant who stayed silent", "We were all asked in front of our masters. What did you expect us to say?", "always", "It isn't our business how others live"),
      o("Yes, but nobody can be a servant here", "Nobody may be a servant here, even by choice.", "free speak", "a servant", "I told you I am happy. You freed me by deciding you know my mind better than I do.", "always", "Nobody can agree to belong to someone"),
      o("No", "Groups that keep servants can't join us.", "", "the servants", "You felt so sorry for us that you sent us back. Now who will ever ask us again?", "always", "Their ways would change ours")] },
  { id: "harm2", era: 2, topic: "harm", title: "The calm medicine",
    text: "Kaspar killed a man in a rage. A new medicine would take away his anger for good. He says he would rather be locked up than stop being himself.",
    ask: "What happens to Kaspar?", o: [
      o("He takes the medicine", "Dangerous people must be cured, even against their will.", "free", "Kaspar", "The man who walks out won't be me. You are ending my life and keeping the body.", "always", "It stops him from killing again"),
      o("He is locked up, as he asks", "Nobody's mind is changed against their will. We lock them up instead.", "", "the dead man's sister", "He could be safe tomorrow. Instead we guard him for sixty years, because he likes his temper.", "always", "His mind belongs to him"),
      o("He is sent to live alone, far away", "Dangerous people live apart from everyone else.", "equal", "Kaspar", "Alone for sixty years. At least a prison has other voices in it. Is this kinder, or just quieter for you?", "always", "Everyone else is safe, and so is his mind")] },
  { id: "voice2", era: 2, topic: "voice", title: "Nine voters",
    text: "Life is so easy that only nine people came to the last vote. They decided everything for ten thousand people. Two of them were asleep.",
    ask: "Does the vote count?", o: [
      o("Yes, the rest chose to stay at home", "Whoever turns up decides.", "say", "a woman who missed it", "I was with my sick mother that day. Seven people who were awake now run my life?", "always", "Everyone had the chance to come"),
      o("No, everyone must vote", "Voting is a duty, and nobody can skip it.", "free", "a man who doesn't care", "You will get ten thousand votes from people who picked the top name to go home. Is that better?", "always", "A place is only ours if we all run it"),
      o("No, pick a hundred people by lottery", "A hundred people picked by lottery decide for everyone.", "say wise", "everyone who wasn't picked", "I have come to every vote for thirty years. Now a coin toss decides that I don't count.", "always", "A lottery is a fair sample of everyone")] },
  { id: "leave2", era: 2, topic: "leaving", title: "The off switch",
    text: "A third of the people want to leave and run their part of the great machine alone. The rest would have no heating for a month while it is split.",
    ask: "Can they split it?", o: [
      o("Yes, now", "Any group can leave with its part, whatever it costs us.", "fed own", "a grandmother in winter", "A month without heating won't make you uncomfortable. It will kill me. Did anyone count that?", "always", "A place you can't leave is a prison"),
      o("Yes, but only when everyone is ready", "Groups can leave only once nobody will suffer for it.", "leave", "the people leaving", "Someone will always say they aren't ready. You have given every one of them a key to our door.", "always", "Leaving shouldn't hurt the people who stay"),
      o("No, the machine belongs to everyone", "Shared things can never be split up.", "leave free", "the people leaving", "Then we can never go, because everything here is shared. Was that the plan from the start?", "always", "Breaking it up could ruin it for good")] },
  { id: "child2", era: 2, topic: "children", title: "The last child",
    text: "People live for two hundred years now, and nobody is in a hurry. No baby has been born for nine years. Pim, aged nine, has nobody to play with.",
    ask: "What do you do about it?", o: [
      o("Nothing, it's nobody's business", "Whether to have children is never our business.", "", "Pim", "I'm the only one. Everyone is very nice to me. Nobody ever wants to run.", "always", "People decide about their own bodies"),
      o("Give honors to anyone who has a baby", "Parents are honored above other people.", "equal", "a woman who can't have children", "You will hand out medals for something I would have given anything to do.", "always", "A place with no children has no future"),
      o("Invite families from elsewhere", "We bring in new families to keep the place young.", "own", "a family who might come", "Do you want us, or our children? What happens to us when they grow up?", "always", "Pim needs friends now, not in ten years")] },
];
