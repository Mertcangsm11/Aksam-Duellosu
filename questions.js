// Akşam Düellosu — soru havuzu
// Karşılaştırma soruları veri setlerinden üretilir; tahmin soruları hem veri
// setlerinden hem de elle yazılmış listeden gelir.

const DATASETS = [
  {
    id: "il", unit: "kişi", est: true, minRatio: 1.12,
    ask: "Hangi ilin nüfusu daha fazla?",
    estQ: (n) => `${n} ilinin nüfusu kaç kişi?`,
    note: "TÜİK 2025",
    items: [
      ["Adana",2283609],["Adıyaman",617821],["Afyonkarahisar",751808],["Ağrı",491489],["Amasya",342242],
      ["Ankara",5910320],["Antalya",2777677],["Artvin",167531],["Aydın",1172107],["Balıkesir",1284517],
      ["Bilecik",228995],["Bingöl",282299],["Bitlis",360423],["Bolu",327173],["Burdur",277226],
      ["Bursa",3263011],["Çanakkale",573976],["Çankırı",200549],["Çorum",519590],["Denizli",1060975],
      ["Diyarbakır",1852356],["Edirne",422438],["Elazığ",605678],["Erzincan",239625],["Erzurum",736877],
      ["Eskişehir",927956],["Gaziantep",2222415],["Giresun",455074],["Gümüşhane",138807],["Hakkari",279681],
      ["Hatay",1577531],["Isparta",445303],["Mersin",1956428],["İstanbul",15754053],["İzmir",4504185],
      ["Kars",268991],["Kastamonu",379934],["Kayseri",1458991],["Kırklareli",379595],["Kırşehir",242777],
      ["Kocaeli",2161171],["Konya",2343409],["Kütahya",570478],["Malatya",755854],["Manisa",1477756],
      ["Kahramanmaraş",1146278],["Mardin",903576],["Muğla",1099547],["Muş",389127],["Nevşehir",320150],
      ["Niğde",374492],["Ordu",768087],["Rize",346947],["Sakarya",1123693],["Samsun",1392403],
      ["Siirt",332369],["Sinop",225848],["Sivas",631401],["Tekirdağ",1208441],["Tokat",614141],
      ["Trabzon",823323],["Tunceli",85083],["Şanlıurfa",2265800],["Uşak",374405],["Van",1112013],
      ["Yozgat",413208],["Zonguldak",585203],["Aksaray",441136],["Bayburt",82836],["Karaman",262355],
      ["Kırıkkale",282830],["Batman",662626],["Şırnak",573666],["Bartın",206663],["Ardahan",90392],
      ["Iğdır",205071],["Yalova",311635],["Karabük",249614],["Kilis",157363],["Osmaniye",564123],["Düzce",415622]
    ]
  },
  {
    id: "dag", unit: "m", est: true, minRatio: 1.08,
    ask: "Hangi dağ daha yüksek?",
    estQ: (n) => `${n} kaç metre yüksekliğinde?`,
    items: [
      ["Everest",8849],["K2",8611],["Kangchenjunga",8586],["Makalu",8485],["Aconcagua",6961],
      ["Denali",6190],["Kilimanjaro",5895],["Elbruz",5642],["Demavend",5610],["Ağrı Dağı",5137],
      ["Mont Blanc",4806],["Matterhorn",4478],["Süphan Dağı",4058],["Kaçkar Dağı",3937],["Erciyes Dağı",3917],
      ["Fuji Dağı",3776],["Etna Yanardağı",3357],["Hasan Dağı",3268],["Olimpos Dağı (Yunanistan)",2918],
      ["Uludağ",2543],["Tahtalı Dağı",2366],["Kosciuszko",2228],["Nemrut Dağı (Adıyaman)",2134],
      ["Kaz Dağı",1774],["Ben Nevis",1345],["Vezüv Yanardağı",1281],["Vinson Masifi",4892],["Cotopaxi",5897]
    ]
  },
  {
    id: "yapi", unit: "m", est: true, minRatio: 1.08,
    ask: "Hangisi daha yüksek?",
    estQ: (n) => `${n} kaç metre yüksekliğinde?`,
    items: [
      ["Burj Halife",828],["Merdeka 118",679],["Tokyo Skytree",634],["Shanghai Kulesi",632],["CN Kulesi",553],
      ["One World Trade Center",541],["Taipei 101",508],["Petronas İkiz Kuleleri",452],["Empire State Binası (anten dahil)",443],
      ["Çamlıca TV Kulesi",369],["Eiffel Kulesi",330],["Keops Piramidi (bugün)",139],["London Eye",135],
      ["Atomium",102],["Big Ben (Elizabeth Kulesi)",96],["Özgürlük Heykeli (kaidesiyle)",93],
      ["Galata Kulesi",63],["Pisa Kulesi",56],["Ayasofya (kubbe tepesi)",55],["Rio'daki İsa Heykeli (kaidesiyle)",38]
    ]
  },
  {
    id: "nehir", unit: "km", est: true, minRatio: 1.1,
    ask: "Hangi nehir daha uzun?",
    estQ: (n) => `${n} nehri kaç km uzunluğunda?`,
    items: [
      ["Nil",6650],["Amazon",6400],["Yangtze",6300],["Yenisey",5539],["Sarı Irmak",5464],["Kongo",4700],
      ["Mekong",4350],["Nijer",4180],["Volga",3530],["İndus",3180],["Tuna",2850],["Fırat",2800],
      ["Ganj",2525],["Dinyeper",2201],["Dicle",1850],["Kızılırmak",1355],["Ren",1233],["Aras",1072],
      ["Elbe",1094],["Sakarya",824],["Sen",777],["Po",652],["Büyük Menderes",584],["Seyhan",560],
      ["Yeşilırmak",519],["Meriç",480],["Thames",346]
    ]
  },
  {
    id: "ulke", unit: "km²", est: true, minRatio: 1.12,
    ask: "Hangi ülkenin yüzölçümü daha büyük?",
    estQ: (n) => `${n} kaç km² büyüklüğünde?`,
    items: [
      ["Rusya",17098246],["Kanada",9984670],["ABD",9833520],["Çin",9596961],["Brezilya",8515767],
      ["Avustralya",7692024],["Hindistan",3287263],["Arjantin",2780400],["Kazakistan",2724900],["Cezayir",2381741],
      ["Suudi Arabistan",2149690],["Meksika",1964375],["Endonezya",1904569],["İran",1648195],["Moğolistan",1564116],
      ["Peru",1285216],["Güney Afrika",1221037],["Kolombiya",1141748],["Mısır",1002450],["Nijerya",923768],
      ["Türkiye",783562],["Şili",756102],["Ukrayna",603550],["İspanya",505990],["İsveç",450295],
      ["Irak",438317],["Japonya",377975],["Almanya",357588],["Finlandiya",338455],["Polonya",312696],
      ["İtalya",301340],["Birleşik Krallık",242495],["Romanya",238397],["Yunanistan",131957],["Küba",109884],
      ["Bulgaristan",110994],["İzlanda",103000],["Güney Kore",100210],["Macaristan",93030],["Portekiz",92212],
      ["Azerbaycan",86600],["Avusturya",83871],["İrlanda",70273],["Gürcistan",69700],["Danimarka",42933],
      ["Hollanda",41850],["İsviçre",41285],["Belçika",30689],["Malta",316]
    ]
  },
  {
    id: "yil", unit: "", est: true, minDiff: 4, lowerWins: true, isYear: true,
    ask: "Hangisi daha önce yaşandı?",
    estQ: (n) => `${n} hangi yıldaydı?`,
    items: [
      ["Malazgirt Savaşı",1071],["Osmanlı Devleti'nin kuruluşu",1299],["İstanbul'un fethi",1453],["Kolomb'un Amerika'ya ulaşması",1492],
      ["Mimar Sinan'ın ölümü",1588],["Newton'un Principia'yı yayımlaması",1687],["Mozart'ın doğumu",1756],["Fransız İhtilali",1789],
      ["Darwin'in Türlerin Kökeni'ni yayımlaması",1859],["Süveyş Kanalı'nın açılışı",1869],["Bell'in telefon patenti",1876],
      ["Edison'un ampul patenti",1879],["Atatürk'ün doğumu",1881],["Özgürlük Heykeli'nin açılışı",1886],["Eiffel Kulesi'nin açılışı",1889],
      ["İlk modern olimpiyatlar",1896],["İlk Nobel ödülleri",1901],["Wright kardeşlerin ilk uçuşu",1903],["Einstein'ın özel görelilik kuramı",1905],
      ["Titanik'in batışı",1912],["Birinci Dünya Savaşı'nın başlaması",1914],["Cumhuriyet'in ilanı",1923],["Harf Devrimi",1928],
      ["Penisilinin keşfi",1928],["İlk Dünya Kupası",1930],["Soyadı Kanunu",1934],["İkinci Dünya Savaşı'nın bitişi",1945],
      ["Everest'e ilk tırmanış",1953],["Sputnik'in fırlatılması",1957],["Gagarin'in uzaya çıkışı",1961],["Beatles'ın ilk albümü",1963],
      ["TRT'nin ilk televizyon yayını",1968],["Ay'a ilk iniş",1969],["Boğaziçi Köprüsü'nün açılışı",1973],["Microsoft'un kuruluşu",1975],
      ["Apple'ın kuruluşu",1976],["İlk Star Wars filminin vizyonu",1977],["Thriller albümünün çıkışı",1982],["Çernobil faciası",1986],
      ["Berlin Duvarı'nın yıkılışı",1989],["Amazon'un kuruluşu",1994],["İlk Harry Potter kitabı",1997],["Google'ın kuruluşu",1998],
      ["Galatasaray'ın UEFA Kupası'nı kazanması",2000],["Euro'nun nakit olarak tedavüle girmesi",2002],["Türkiye'nin Eurovision birinciliği",2003],
      ["Facebook'un kuruluşu",2004],["YouTube'un kuruluşu",2005],["İlk iPhone'un tanıtılması",2007],["Bitcoin'in ortaya çıkışı",2009],
      ["Instagram'ın kuruluşu",2010],["Marmaray'ın açılışı",2013],["İstanbul Havalimanı'nın açılışı",2018],["ChatGPT'nin çıkışı",2022]
    ]
  },
  {
    id: "hayvan", unit: "kg", est: false, minRatio: 1.6,
    ask: "Hangisi daha ağır? (ortalama yetişkin)",
    items: [
      ["Mavi balina",150000],["Afrika fili",6000],["Beyaz gergedan",2300],["Su aygırı",1500],["Zürafa",1000],
      ["At",500],["Tuzlu su timsahı",450],["Kutup ayısı",450],["Aslan",190],["Goril",160],["Devekuşu",110],
      ["Dev panda",100],["İnsan",70],["Şempanze",50],["Kurt",40],["İmparator penguen",30],["Koala",9],
      ["Kedi",4.5],["Kel kartal",5],["Tavşan",2],["Kirpi",0.8],["Hamster",0.15],["Fare",0.025],["Sinek kuşu",0.004]
    ]
  }
];

// Elle yazılmış tahmin soruları: [soru, cevap, birim]
const ESTIMATES = [
  ["Dünyanın en büyük yolcu gemisi Icon of the Seas kaç metre uzunluğunda?",365,"m"],
  ["Tarihin en uzun gemisi Seawise Giant kaç metre uzunluğundaydı?",458,"m"],
  ["Titanik kaç metre uzunluğundaydı?",269,"m"],
  ["Ay, Dünya'dan ortalama kaç km uzakta?",384400,"km"],
  ["Güneş, Dünya'dan kaç milyon km uzakta?",150,"milyon km"],
  ["Işık bir saniyede kaç km yol alır?",299792,"km"],
  ["Dünya'nın ekvator çevresi kaç km?",40075,"km"],
  ["Yetişkin bir insanın vücudunda kaç kemik var?",206,"kemik"],
  ["Bir piyanoda kaç tuş var?",88,"tuş"],
  ["Bir yılda (365 gün) kaç saat var?",8760,"saat"],
  ["Bir günde kaç saniye var?",86400,"saniye"],
  ["Türkiye'de kaç ilçe var?",973,"ilçe"],
  ["İstanbul Boğazı kaç km uzunluğunda?",31,"km"],
  ["Van Gölü kaç km² büyüklüğünde?",3713,"km²"],
  ["Mariana Çukuru'nun en derin noktası kaç metre?",10935,"m"],
  ["Dünya nüfusu yaklaşık kaç milyar?",8.2,"milyar"],
  ["Sahra Çölü kaç milyon km²?",9.2,"milyon km²"],
  ["Ses havada saniyede kaç metre yol alır?",343,"m/sn"],
  ["Maraton kaç km?",42.195,"km"],
  ["Olimpik yüzme havuzu kaç metre uzunluğunda?",50,"m"],
  ["Basketbol potası yerden kaç cm yükseklikte?",305,"cm"],
  ["Erkekler voleybolunda file kaç cm yükseklikte?",243,"cm"],
  ["Usain Bolt'un 100 metre dünya rekoru kaç saniye?",9.58,"sn"],
  ["Bir zürafanın boyu yaklaşık kaç metre?",5.5,"m"],
  ["Mavi balinanın boyu en fazla kaç metreye ulaşır?",30,"m"],
  ["Çita en fazla saatte kaç km hıza ulaşır?",110,"km/sa"],
  ["Fillerde gebelik kaç ay sürer?",22,"ay"],
  ["Yetişkin bir insan beyni kaç gram gelir?",1400,"g"],
  ["Yetişkin bir insanın vücudunda kaç litre kan var?",5,"litre"],
  ["Yetişkin bir insanın ağzında kaç diş var?",32,"diş"],
  ["Burj Halife kaç katlı?",163,"kat"],
  ["15 Temmuz Şehitler Köprüsü kaç metre uzunluğunda?",1560,"m"],
  ["1915 Çanakkale Köprüsü'nün iki kulesi arası kaç metre?",2023,"m"],
  ["Mona Lisa tablosunun yüksekliği kaç cm?",77,"cm"],
  ["Ayasofya'nın kubbe çapı yaklaşık kaç metre?",31,"m"],
  ["Venezuela'daki Angel Şelalesi kaç metre yüksekliğinde?",979,"m"],
  ["Baykal Gölü'nün en derin yeri kaç metre?",1642,"m"],
  ["Türk alfabesinde kaç harf var?",29,"harf"],
  ["Uluslararası Uzay İstasyonu yerden yaklaşık kaç km yükseklikte?",400,"km"],
  ["Dünya kaç milyar yaşında?",4.5,"milyar yıl"],
  ["Evren kaç milyar yaşında?",13.8,"milyar yıl"],
  ["Güneş'in yüzey sıcaklığı yaklaşık kaç °C?",5500,"°C"],
  ["İnsan hücresinde kaç kromozom var?",46,"kromozom"],
  ["Ahtapotun kaç kalbi var?",3,"kalp"],
  ["İnsan kalbi bir günde yaklaşık kaç kez atar?",100000,"atış"],
  ["Golden Gate Köprüsü toplam kaç metre uzunluğunda?",2737,"m"],
  ["Panama Kanalı kaç km uzunluğunda?",82,"km"],
  ["Süveyş Kanalı kaç km uzunluğunda?",193,"km"],
  ["Trans-Sibirya demiryolu kaç km uzunluğunda?",9289,"km"],
  ["Çin Seddi bütün kollarıyla kaç km uzunluğunda?",21196,"km"],
  ["Sultanahmet Camii'nin kaç minaresi var?",6,"minare"],
  ["Türkiye Büyük Millet Meclisi'nde kaç milletvekili var?",600,"vekil"],
  ["Avrupa Birliği'nin kaç üye ülkesi var?",27,"ülke"],
  ["Birleşmiş Milletler'in kaç üye ülkesi var?",193,"ülke"],
  ["A4 kağıdının uzun kenarı kaç mm?",297,"mm"],
  ["Harry Potter serisinde kaç kitap var?",7,"kitap"],
  ["Friends dizisi kaç sezon sürdü?",10,"sezon"],
  ["Game of Thrones kaç sezon sürdü?",8,"sezon"],
  ["Breaking Bad kaç sezon sürdü?",5,"sezon"],
  ["Titanik filmi kaç Oscar kazandı?",11,"Oscar"],
  ["Aşk-ı Memnu dizisi kaç bölüm sürdü?",79,"bölüm"],
  ["Muhteşem Yüzyıl dizisi kaç bölüm sürdü?",139,"bölüm"],
  ["Bir iskambil destesinde (jokersiz) kaç kart var?",52,"kart"],
  ["Tavlada her oyuncunun kaç pulu var?",15,"pul"],
  ["Okey oyununda toplam kaç taş var?",106,"taş"],
  ["İstiklal Marşı kaç kıta?",10,"kıta"],
  ["Atatürk Nutuk'u toplam kaç saatte okudu?",36,"saat"],
  ["Dünyada yaklaşık kaç dil konuşuluyor?",7000,"dil"],
  ["Satranç tahtasında kaç kare var?",64,"kare"],
  ["Bir futbol maçında (uzatmasız) normal süre kaç dakika?",90,"dk"],
  ["Türkiye'nin kıyı şeridi kaç km uzunluğunda?",8333,"km"],
  ["İnsan kafasında ortalama kaç saç teli bulunur?",100000,"tel"],
  ["Ankara ile İstanbul arası karayoluyla yaklaşık kaç km?",450,"km"],
  ["Niagara Şelalesi (At Nalı) kaç metre yüksekliğinde?",51,"m"],
  ["Kapalıçarşı'da yaklaşık kaç dükkan var?",4000,"dükkan"],
  ["Bir futbol topunun çevresi yaklaşık kaç cm?",69,"cm"],
  ["Dünya, Güneş etrafında saniyede kaç km hızla döner?",30,"km/sn"]
];

export { DATASETS, ESTIMATES };
