// Deadline: Last Soldier — Mission: Rescue The Survivors
// Story & Mission Configuration (Award Room phase will be added next)

const STORY = {
  gameTitle: "DEADLINE: LAST SOLDIER",
  missionTitle: "MISSION: RESCUE THE SURVIVORS",
  tagline: [
    "SURVIVE THE APOCALYPSE.",
    "EARN YOUR WEAPONS.",
    "RESCUE THE SURVIVORS.",
    "EARN THE GOLD MEDAL.",
    "BREAK THE DEATH RECORD.",
    "BECOME THE BEST SOLDIER."
  ],

  intro: {
    heading: "ZOMBIE OUTBREAK",
    summary:
      "Duniya mein ek khatarnak zombie outbreak ho chuka hai. Shehar tabah ho chuke hain, " +
      "log zombies mein badal chuke hain aur kuch hi insaan zinda bache hain. " +
      "4 survivors alag-alag Blue Locations par zombies ke beech phansi hui hain. " +
      "Unhe dhoondho, gate guards ko khatam karo, rescue karo aur Yellow Evacuation Point tak pahunchao."
  },

  mapConfig: {
    blueLocationsCount: 4,
    guardsPerGate: 4,
    randomizedGuardPlacement: true,
    orderFixed: false,
    yellowEvacuationPoint: true,
    blueLocations: [
      { id: 1, name: "Blue Zone NW — Abandoned Depot", x: 100, z: 100, dressName: "Crimson Red", dressColor: "#ef4444" },
      { id: 2, name: "Blue Zone NE — Old Clinic", x: 400, z: 100, dressName: "Emerald Green", dressColor: "#10b981" },
      { id: 3, name: "Blue Zone SW — Metro Shelter", x: 100, z: 400, dressName: "Royal Purple", dressColor: "#8b5cf6" },
      { id: 4, name: "Blue Zone SE — Dock Warehouse", x: 400, z: 400, dressName: "Golden Amber", dressColor: "#f59e0b" }
    ],
    evacuationPoint: {
      name: "Yellow Flag — Evacuation Gate",
      x: 250,
      z: 450
    }
  },

  rules: {
    evacuationUnlock:
      "Evacuation Gate tab tak nahi khulega jab tak player sabhi 4 survivors ko Blue Locations se rescue nahi kar leta. " +
      "Important Rule: Chaaron survivors ko rescue karne ke baad agar woh evacuation point tak pahunchne se pehle mar bhi jaate hain, " +
      "tab bhi Evacuation Gate khula rahega.",
    bulletproofVest:
      "Weapon House se Special Bulletproof Vest (100 Coins) khareed kar rescued survivors ko diya ja sakta hai. " +
      "Jab zombies unke paas aate hain, pakadte hain ya bite karte hain, toh vest ki security low hoti hai—khatam hone se pehle naya vest khareedna zaroori hai."
  },

  economy: {
    startingCoins: 0,
    zombieCoins: {
      biter: 10,
      longarm: 15,
      grabber: 20,
      gateGuard: 25
    },
    weapons: {
      pistol: { name: "Pistol", unlockCost: 0, startTotalAmmo: 24, magSize: 12, packSize: 12, packCost: 20 },
      ak47: { name: "AK-47", unlockCost: 200, startTotalAmmo: 0, magSize: 100, packSize: 100, packCost: 75 },
      missileGun: { name: "Missile Gun", unlockCost: 400, startTotalAmmo: 0, magSize: 12, packSize: 12, packCost: 120 }
    },
    bulletproofVestCost: 100
  },

  // Future Phase: Award Room & Ruby System
  awardRoomPlanned: {
    rewardsByAliveCount: {
      0: "LOSER (Patthar aur joote)",
      1: "GOOD JOB",
      2: "GOOD JOB",
      3: "IRON MEDAL",
      4: "SILVER MEDAL",
      5: "GOLD MEDAL (5th bonus survivor)"
    },
    rubyRule:
      "Jo player Gold Medal ke saath sabse kam deaths mein mission complete karega, use rare Ruby aur 'THE BEST SOLDIER' title milega."
  }
};

if (typeof window !== "undefined") {
  window.MISSION_STORY = STORY;
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = STORY;
}