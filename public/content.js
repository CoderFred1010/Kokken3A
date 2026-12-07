// ============================================================
//  ALT INDHOLD PÅ SIDEN – ret her.
//  Tekster findes på dansk (da) og engelsk (en).
// ============================================================

window.CONTENT = {
  // ---------- Generelt ----------
  // Alle værelser i køkkenet (bruges i dropdowns)
  rooms: [331, 332, 333, 334, 335, 336, 337, 338, 339, 340, 341, 342, 343, 344, 345, 346, 347],

  rulesDocUrl: "https://docs.google.com/document/d/1w1-ySRIxbeXaqXFQ7hYGBQz4BEJFfWvowT6dQLk1QLU/edit?tab=t.0",
  mobilePayUrl: "https://qr.mobilepay.dk/box/7f954a37-6114-49f4-86f8-8a0e3eddbfb6/pay-in",

  ui: {
    da: {
      tabs: { hjem: "Hjem", rengoering: "Rengøring", regler: "Regler", koeleskab: "Køleskab & fryser", affald: "Affald", kalender: "Kalender", kasse: "Køkkenkasse" },
      footer: "Køkken 3A · Spørgsmål? Tag det op til næste køkkenmøde.",
      room: "Værelse",
      group: "Gruppe",
      week: "Uge",
    },
    en: {
      tabs: { hjem: "Home", rengoering: "Cleaning", regler: "Rules", koeleskab: "Fridge & freezer", affald: "Waste", kalender: "Calendar", kasse: "Kitchen fund" },
      footer: "Kitchen 3A · Questions? Bring them up at the next kitchen meeting.",
      room: "Room",
      group: "Group",
      week: "Week",
    },
  },

  // ---------- Hjem ----------
  hjem: {
    da: {
      title: "Velkommen til Køkken 3A",
      intro: "Rengøringsplan, køleskabspladser, affaldssortering, køkkenmøder og køkkenkassen samlet ét sted.",
      nextMeeting: "Kommende i kalenderen",
      noMeeting: "Der er ikke planlagt noget møde endnu.",
      seeCalendar: "Se kalender",
      cleaningNow: "Rengøring denne uge",
      cleaningPaused: "Ingen rengøring denne uge",
      resumes: "Rengøringen starter igen",
      seeCleaning: "Se rengøringsplan",
      contacts: "Hvem skal jeg kontakte?",
      quick: "Genveje",
    },
    en: {
      title: "Welcome to Kitchen 3A",
      intro: "Cleaning schedule, fridge spots, waste sorting, kitchen meetings and the kitchen fund – all in one place.",
      nextMeeting: "Coming up",
      noMeeting: "No meeting has been scheduled yet.",
      seeCalendar: "See calendar",
      cleaningNow: "Cleaning this week",
      cleaningPaused: "No cleaning this week",
      resumes: "Cleaning starts again",
      seeCleaning: "See cleaning schedule",
      contacts: "Who do I contact?",
      quick: "Quick links",
    },
    // Kontaktpersoner – tom liste = sektionen vises ikke.
    // Eksempel: { name: "Navn", what: { da: "Rengøringsartikler", en: "Cleaning supplies" } }
    contacts: [],
  },

  // ---------- Rengøring ----------
  // Rotation: gruppe 1 startede uge 38 (mandag 14. sep 2026), derefter én gruppe pr. uge.
  // Uger i "pauses" springes over (rotationen fortsætter bagefter, hvor den slap).
  cleaning: {
    anchorMonday: "2026-09-14",
    pauses: [["2026-12-14", "2027-01-03"]], // ingen rengøring uge 51–53
    groups: [
      { rooms: [331, 332, 333] },
      { rooms: [335, 336, 337, 338], inactive: [336] },
      { rooms: [339, 340, 341] },
      { rooms: [342, 343, 344, 334], inactive: [343] },
      { rooms: [345, 346, 347] },
    ],
    da: {
      title: "Rengøring",
      intro: "Én gruppe gør køkkenet rent hver uge – hele listen, ikke kun gulvet. Mød op, ellers bliver det meldt til beboerrådet.",
      thisWeek: "Denne uge", nextWeek: "Næste uge", swapped: "Byttet", pauseWeek: "Sæt ugen på pause", pauseHelp: "Ingen rengøring i ugen. Rotationen springer ugen over, så de næste grupper rykker en uge.", unpauseWeek: "Ophæv pausen – der skal gøres rent i denne uge", pausedHelp: "Denne uge er sat på pause. Ophæver du pausen, rykker de næste grupper en uge frem.", editWeek: "Ret hvem der gør rent", whoCleans: "Hvem gør rent denne uge?", usualMembers: "Gruppens faste medlemmer", resetWeek: "Nulstil til gruppens faste medlemmer", weekHelp: "Byt med nogen? Sæt flueben ved dem, der gør rent i denne uge. Gruppen og rotationen ændres ikke.", showMore: "Vis flere uger", noCleaning: "Ingen rengøring",
      schedule: "Rengøringskalender",
      weekNow: "Vi er i uge",
      prev: "Forrige måned", next: "Næste måned", today: "I dag",
      editGroups: "Ret grupper",
      groupsHelp: "Skriv værelsesnumre adskilt af komma. Sæt parentes om værelser uden andel i køkkenet, fx (336). Rækkefølgen i rotationen ændres ikke.",
      groups: "Grupper",
      inactiveNote: "Værelser i parentes har ingen andel i køkkenet / står tomme lige nu.",
      findGroup: "Find din gruppe",
      roomPlaceholder: "Værelsesnr., fx 339",
      yourGroup: "Du er i gruppe",
      noGroup: "Værelset findes ikke i nogen gruppe.",
      paused: "Pause",
      checklist: "Tjekliste",
      checklistNote: "Sæt flueben mens I gør rent. Fluebenene gemmes kun på din egen telefon.",
      reset: "Nulstil tjekliste",
      progress: "klaret",
    },
    en: {
      title: "Cleaning",
      intro: "One group cleans the kitchen each week – the whole list, not just the floor. Show up, or it will be reported to the residence council.",
      thisWeek: "This week", nextWeek: "Next week", swapped: "Swapped", pauseWeek: "Pause this week", pauseHelp: "No cleaning this week. The rotation skips it, so the following groups move one week later.", unpauseWeek: "Remove the pause – there is cleaning this week", pausedHelp: "This week is paused. If you remove the pause, the following groups move one week earlier.", editWeek: "Change who cleans", whoCleans: "Who cleans this week?", usualMembers: "The group's regular members", resetWeek: "Reset to the group's regular members", weekHelp: "Swapping with someone? Tick the people cleaning this week. The group and rotation stay the same.", showMore: "Show more weeks", noCleaning: "No cleaning",
      schedule: "Cleaning calendar",
      weekNow: "We are in week",
      prev: "Previous month", next: "Next month", today: "Today",
      editGroups: "Edit groups",
      groupsHelp: "Write room numbers separated by commas. Put parentheses around rooms with no part in the kitchen, e.g. (336). The rotation order doesn't change.",
      groups: "Groups",
      inactiveNote: "Rooms in parentheses have no part in the kitchen / are empty at the moment.",
      findGroup: "Find your group",
      roomPlaceholder: "Room no., e.g. 339",
      yourGroup: "You are in group",
      noGroup: "That room isn't in any group.",
      paused: "Break",
      checklist: "Checklist",
      checklistNote: "Tick things off while you clean. Ticks are only saved on your own phone.",
      reset: "Reset checklist",
      progress: "done",
    },
    checklistSections: [
      {
        heading: { da: "Hvidevarer", en: "Appliances" },
        icon: "🔌",
        items: [
          { da: "Let rengøring inde i ovnene", en: "Light cleaning inside the ovens" },
          { da: "Mikroovnen indvendigt og udvendigt, inkl. tallerkenen", en: "Clean the microwave inside and outside, including the tray" },
          { da: "Vask fælles klude, viskestykker og grydelapper (beskidte i den gule Netto-pose)", en: "Wash the shared cloths, towels and oven mitts (dirty ones go in the yellow Netto bag)" },
          { da: "Fællesskabene (til højre for køleskabene) indvendigt og udvendigt", en: "Inside and outside the shared cabinets (right of the fridges)" },
        ],
      },
      {
        heading: { da: "Overflader", en: "Surfaces" },
        icon: "🧽",
        items: [
          { da: "Alle køkkenborde", en: "All counters" },
          { da: "Hylderne og skabet ved siden af køleskabene", en: "The shelves and the cabinet beside the fridges" },
          { da: "Oven på køleskabene, hvor gryderne står – tag dem ud og vask også væggene", en: "On top of the fridges where the pots are – take them out and clean the walls too" },
          { da: "Køleskabenes yderside og kanter", en: "The outside and edges of the fridges" },
          { da: "Væggene bag vaske og komfurer", en: "The walls behind the sinks and stoves" },
          { da: "Skrab og rengør komfurerne", en: "Scrape and clean the stoves" },
          { da: "Emhætterne over komfurerne", en: "The hoods above the stoves" },
          { da: "Ovnenes yderside", en: "The outside of the ovens" },
          { da: "Ovnskuffen indvendigt og udvendigt", en: "The oven drawer inside and outside" },
        ],
      },
      {
        heading: { da: "Vask og affald", en: "Sinks and trash" },
        icon: "🗑️",
        items: [
          { da: "Vaske og vandhaner", en: "Sinks and faucets" },
          { da: "Under vasken og begge sider af skabslågen", en: "Under the sink and both sides of the cabinet door" },
          { da: "Tag skraldet ud", en: "Take the trash out" },
          { da: "Vask skraldespandene – særligt glas og metal, så der ikke kommer mug", en: "Clean the trash bins – especially glass and metal, to avoid mould" },
        ],
      },
      {
        heading: { da: "Gulv", en: "Floor" },
        icon: "🧹",
        items: [
          { da: "Sæt skamlerne op på bordet", en: "Put the stools up on the table" },
          { da: "Støvsug / fej", en: "Vacuum / sweep" },
          { da: "Vask gulvet", en: "Wash the floor" },
          { da: "Tør skamler og bord af bagefter", en: "Wipe the stools and table afterwards" },
        ],
      },
      {
        heading: { da: "Til sidst", en: "Lastly" },
        icon: "✨",
        items: [{ da: "Sæt alt pænt på plads igen", en: "Put everything back nicely" }],
      },
    ],
  },

  // ---------- Regler ----------
  regler: {
    da: {
      title: "Regler",
      intro: "De fulde køkkenregler og mødereferaterne ligger i et fælles Google-dokument.",
      openDoc: "Åbn reglerne (Google Docs)",
      summary: "Det vigtigste kort fortalt",
      items: [
        "Mød op til køkkenmøderne og til din gruppes rengøringsuge.",
        "Gør HELE rengøringslisten, når det er jeres uge.",
        "Udebliver nogen fra rengøringen, så giv besked i gruppechatten – det bliver meldt til beboerrådet.",
        "Alle betaler 10 kr. om måneden til køkkenkassen (MobilePay-boksen).",
        "Øverste hylde i køleskab 1–3 er fælles. Resten er personlige pladser.",
        "Skyl glas og metal, før det smides ud, så der ikke kommer mug i spandene.",
      ],
    },
    en: {
      title: "Rules",
      intro: "The full kitchen rules and the meeting notes are in a shared Google Doc.",
      openDoc: "Open the rules (Google Docs)",
      summary: "The essentials",
      items: [
        "Show up for kitchen meetings and for your group's cleaning week.",
        "Do the WHOLE cleaning list when it's your week.",
        "If someone skips their cleaning, say so in the group chat – it will be reported to the residence council.",
        "Everyone pays 10 kr. a month to the kitchen fund (the MobilePay box).",
        "The top shelf in fridges 1–3 is shared. The rest are personal spots.",
        "Rinse glass and metal before throwing it out, so the bins don't get mouldy.",
      ],
    },
  },

  // ---------- Køleskab & fryser ----------
  // Køleskabe set forfra, venstre mod højre. Hylder oppefra og ned. "shared" = fælles hylde.
  koeleskab: {
    da: {
      title: "Køleskab & fryser",
      intro: "Fire køleskabe med en fryser under hver, plus en høj ekstrafryser. Øverste hylde i køleskab 1–3 er fælles.",
      fridge: "Køleskab",
      freezer: "Fryser",
      extraFreezer: "Ekstra fryser",
      shelf: "Hylde",
      drawer: "Skuffe",
      shared: "Fælles",
      empty: "Tom",
      edit: "Ret plads",
      who: "Hvem har pladsen?",
      editHelp: "Klik på en plads for at ændre, hvem der har den (kræver køkkenkoden).",
      search: "Find dit værelse, fx 339",
      notFound: "Ikke fundet",
      yourFridge: "Dine pladser",
      yourFreezer: "Din fryserplads",
      freezerTodo: "",
    },
    en: {
      title: "Fridge & freezer",
      intro: "Four fridges with a freezer under each, plus a tall extra freezer. The top shelf in fridges 1–3 is shared.",
      fridge: "Fridge",
      freezer: "Freezer",
      extraFreezer: "Extra freezer",
      shelf: "Shelf",
      drawer: "Drawer",
      shared: "Shared",
      empty: "Empty",
      edit: "Edit spot",
      who: "Who has this spot?",
      editHelp: "Click a spot to change who has it (requires the kitchen code).",
      search: "Find your room, e.g. 339",
      notFound: "Not found",
      yourFridge: "Your spots",
      yourFreezer: "Your freezer spot",
      freezerTodo: "",
    },
    // Fryseren under hvert køleskab går til de tre første på køleskabet.
    // Resten (den sidste fra hvert køleskab, og to fra køleskab 4) bruger ekstrafryseren.
    fridges: [
      { shelves: ["shared", 331, 332, 333, 334], freezer: [331, 332, 333] },
      { shelves: ["shared", 335, 336, 337, 338], freezer: [335, 336, 337] },
      { shelves: ["shared", 339, 340, 341, 342], freezer: [339, 340, 341] },
      { shelves: [343, 344, 345, 346, 347], freezer: [343, 344, 345] },
    ],
    extraFreezer: [334, 338, 342, 346, 347], // 5 pladser
  },

  // ---------- Affaldssortering ----------
  affald: {
    da: {
      title: "Affaldssortering",
      intro: "Vi sorterer i fem spande i køkkenet. Er du i tvivl, så kom det i restaffald.",
      yes: "Ja tak",
      no: "Nej tak",
      tip: "Skyl glas og metal, før det kommer i spanden – ellers bliver der mug.",
      other: "Pap, papir, batterier og farligt affald hører ikke til i køkkenspandene – brug kollegiets affaldsrum.",
    },
    en: {
      title: "Waste sorting",
      intro: "We sort into five bins in the kitchen. If in doubt, put it in residual waste.",
      yes: "Yes please",
      no: "No thanks",
      tip: "Rinse glass and metal before it goes in the bin – otherwise it gets mouldy.",
      other: "Cardboard, paper, batteries and hazardous waste don't go in the kitchen bins – use the residence's waste room.",
    },
    fractions: [
      {
        key: "mad", icon: "🍎", name: { da: "Madaffald", en: "Food waste" },
        yes: { da: ["Madrester, også kød og fisk", "Frugt- og grøntrester, skræller", "Kaffegrums og teposer", "Brød, ris og pasta"], en: ["Leftovers, including meat and fish", "Fruit and vegetable scraps and peels", "Coffee grounds and tea bags", "Bread, rice and pasta"] },
        no: { da: ["Emballage", "Servietter og køkkenrulle", "Væsker og olie"], en: ["Packaging", "Napkins and paper towels", "Liquids and oil"] },
      },
      {
        key: "plast", icon: "🧴", name: { da: "Plastik", en: "Plastic" },
        yes: { da: ["Plastbakker, bægre og låg", "Plastflasker og dunke", "Plastposer og folie", "Skyl let – behøver ikke være helt ren"], en: ["Plastic trays, tubs and lids", "Plastic bottles and containers", "Plastic bags and film", "Rinse lightly – doesn't need to be spotless"] },
        no: { da: ["Plast med madrester", "Plast med farlige kemikalier", "Chipsposer (sølv indeni)"], en: ["Plastic with food left in it", "Plastic that held hazardous chemicals", "Crisp bags (silver inside)"] },
      },
      {
        key: "glas", icon: "🍾", name: { da: "Glas", en: "Glass" },
        yes: { da: ["Flasker og syltetøjsglas", "Glasemballage til mad og drikke – skyllet"], en: ["Bottles and jars", "Glass food and drink containers – rinsed"] },
        no: { da: ["Porcelæn og keramik", "Drikkeglas, spejle og vinduesglas", "Ildfaste fade og pærer"], en: ["Porcelain and ceramics", "Drinking glasses, mirrors and window glass", "Oven dishes and light bulbs"] },
      },
      {
        key: "metal", icon: "🥫", name: { da: "Metal", en: "Metal" },
        yes: { da: ["Konservesdåser – skyllet", "Drikkedåser uden pant", "Låg og kapsler", "Ren alufolie og -bakker"], en: ["Tin cans – rinsed", "Drink cans without deposit", "Lids and bottle caps", "Clean foil and foil trays"] },
        no: { da: ["Batterier og elektronik", "Spraydåser med indhold", "Dåser med kemikalier eller olie"], en: ["Batteries and electronics", "Aerosol cans with contents", "Cans with chemicals or oil"] },
      },
      {
        key: "rest", icon: "🗑️", name: { da: "Restaffald", en: "Residual waste" },
        yes: { da: ["Alt, der ikke passer i de andre spande", "Snavset emballage", "Køkkenrulle og servietter", "Chipsposer"], en: ["Anything that doesn't fit the other bins", "Dirty packaging", "Paper towels and napkins", "Crisp bags"] },
        no: { da: ["Ting, der kan genbruges", "Batterier og farligt affald", "Pantflasker – aflevér dem i butikken"], en: ["Things that can be recycled", "Batteries and hazardous waste", "Deposit bottles – return them to the shop"] },
      },
    ],
  },

  // ---------- Kalender ----------
  kalender: {
    da: {
      title: "Køkkenmøder", upcoming: "Kommende møder", none: "Ingen planlagte møder.",
      create: "Opret møde", date: "Dato", time: "Tidspunkt", mtitle: "Titel", mtitleDefault: "Køkkenmøde",
      note: "Noter (valgfri)", code: "Køkkenkode", save: "Gem møde", delete: "Slet", confirmDelete: "Bekræft sletning",
      saved: "Mødet er oprettet.", deleted: "Mødet er slettet.", wrongCode: "Forkert køkkenkode.",
      invalid: "Udfyld dato, tidspunkt og titel.", error: "Noget gik galt. Prøv igen.", loading: "Henter møder…",
      subscribe: "Abonnér i din kalender",
      subscribeHelp: "Tilføj linket som abonnement i Google/Apple/Outlook-kalender, så kommer møderne automatisk ind.",
      copy: "Kopiér link", copied: "Kopieret!", at: "kl.",
      notesLink: "Mødereferater ligger i Google-dokumentet",
      notes: "Noter", noNotes: "Ingen noter endnu.", editNotes: "Ret / tilføj noter", close: "Luk", past: "Tidligere møder",
      timeOptional: "Tidspunkt (kan tilføjes senere)", timeTbd: "tidspunkt følger",
      edit: "Ret", editTitle: "Ret begivenhed", update: "Gem ændringer", cancel: "Annullér", updated: "Ændringerne er gemt.",
    },
    en: {
      title: "Kitchen meetings", upcoming: "Upcoming meetings", none: "No meetings scheduled.",
      create: "Create meeting", date: "Date", time: "Time", mtitle: "Title", mtitleDefault: "Kitchen meeting",
      note: "Notes (optional)", code: "Kitchen code", save: "Save meeting", delete: "Delete", confirmDelete: "Confirm delete",
      saved: "The meeting has been created.", deleted: "The meeting has been deleted.", wrongCode: "Wrong kitchen code.",
      invalid: "Please fill in date, time and title.", error: "Something went wrong. Please try again.", loading: "Loading meetings…",
      subscribe: "Subscribe in your calendar",
      subscribeHelp: "Add the link as a subscription in Google/Apple/Outlook calendar and the meetings will appear automatically.",
      copy: "Copy link", copied: "Copied!", at: "at",
      notesLink: "Meeting notes are in the Google Doc",
      notes: "Notes", noNotes: "No notes yet.", editNotes: "Edit / add notes", close: "Close", past: "Past meetings",
      timeOptional: "Time (can be added later)", timeTbd: "time to be announced",
      edit: "Edit", editTitle: "Edit event", update: "Save changes", cancel: "Cancel", updated: "Your changes have been saved.",
    },
  },

  // ---------- Køkkenkasse ----------
  kasse: {
    da: {
      title: "Køkkenkasse",
      intro: "Alle betaler 10 kr. om måneden til MobilePay-boksen. Pengene går til rengøringsartikler til køkkenet.",
      amount: "10 kr. / måned",
      scan: "Scan QR-koden med din telefon",
      open: "Åbn i MobilePay",
      openHelp: "Er du på telefonen? Tryk på knappen i stedet for at scanne.",
      buys: "Det køber vi for pengene",
      items: ["Børster og stålbørster", "Ajax-spray", "Køkkenrulle", "Sæbe og opvaskemiddel"],
      missing: "Mangler der noget? Skriv i gruppechatten.",
    },
    en: {
      title: "Kitchen fund",
      intro: "Everyone pays 10 kr. a month to the MobilePay box. The money pays for cleaning supplies for the kitchen.",
      amount: "10 kr. / month",
      scan: "Scan the QR code with your phone",
      open: "Open in MobilePay",
      openHelp: "On your phone? Tap the button instead of scanning.",
      buys: "What the money buys",
      items: ["Brushes and metal brushes", "Ajax spray", "Paper towels", "Soap and dish soap"],
      missing: "Something missing? Write in the group chat.",
    },
  },
};
