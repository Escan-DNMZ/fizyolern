// Klinik zu den Muskeln: bei welchen Sportarten / Pathologien ein Muskel auffällig ist und welche Symptome der Patient schildert.
// Eigene Zusammenstellung aus Standardwissen (keine Unterrichtsmaterialien). Eine Zeile = eine Aussage.
//  m   = Muskeln, zu denen die Aussage passt (mehrere möglich, z. B. Mm. glutei medius et minimus)
//  typ = 'sport' | 'path' | 'sym'
//  de  = Aussage (Prüfungssprache) · tr = kurze Hilfe
//  x   = Name der Pathologie, wenn er den Muskel verrät – wird erst nach der Antwort (und in der Lektion) gezeigt
export const KLINIK = [
  // ── M. gluteus maximus ──
  { id: 'gmax-sport', m: ['gluteus_maximus'], typ: 'sport', de: 'Sprint, Kniebeugen/Gewichtheben, Treppen- und Berglauf: kräftige Hüftextension gegen Widerstand', tr: 'Sprint, squat/halter, merdiven ve yokuş koşusu: dirence karşı güçlü kalça ekstansiyonu' },
  { id: 'gmax-path1', m: ['gluteus_maximus'], typ: 'path', de: 'Schwäche oder Lähmung (N. gluteus inferior), z. B. nach Hüft-OP oder bei LWS-Problemen: der Rumpf wird beim Gehen nach hinten geneigt', x: '„Gluteus-maximus-Hinken“', tr: 'Zayıflık ya da felç (N. gluteus inferior): gövde arkaya yatırılarak yürünür' },
  { id: 'gmax-path2', m: ['gluteus_maximus'], typ: 'path', de: 'Zerrung beim Sprint oder Überlastung bei ISG-/LWS-Beschwerden (Muskel „arbeitet nicht mit“)', tr: 'Sprintte zorlanma; bel/ISG şikâyetlerinde kasın devreye girmemesi' },
  { id: 'gmax-sym1', m: ['gluteus_maximus'], typ: 'sym', de: '„Ich komme kaum aus dem Stuhl hoch und Treppensteigen fällt mir schwer.“', tr: 'Sandalyeden kalkmak ve merdiven çıkmak zor' },
  { id: 'gmax-sym2', m: ['gluteus_maximus'], typ: 'sym', de: '„Beim Gehen lehne ich den Oberkörper nach hinten, sonst knicke ich in der Hüfte nach vorn ein.“', tr: 'Yürürken gövdeyi arkaya yatırma (yoksa kalça öne bükülür)' },

  // ── M. gluteus medius ──
  { id: 'gmed-sport', m: ['gluteus_medius'], typ: 'sport', de: 'Langstreckenlauf, Fußball, Tanzen: Einbeinstand bei jedem Schritt – das Becken muss in der Frontalebene stabil bleiben', tr: 'Uzun mesafe koşusu, futbol, dans: her adımda tek ayak üstünde pelvisi dengede tutar' },
  { id: 'gmed-path1', m: ['gluteus_medius', 'gluteus_minimus'], typ: 'path', de: 'Insuffizienz der Hüftabduktoren: Trendelenburg-Zeichen (Becken sinkt zur Spielbeinseite) bzw. Duchenne-Hinken', tr: 'Abdüktör yetersizliği: Trendelenburg (pelvis havadaki bacak tarafına düşer), Duchenne' },
  { id: 'gmed-path2', m: ['gluteus_medius', 'gluteus_minimus'], typ: 'path', de: 'Tendinopathie am Trochanter major (Greater Trochanteric Pain Syndrome, früher „Bursitis trochanterica“)', tr: 'Trochanter major tendinopatisi (GTPS)' },
  { id: 'gmed-sym1', m: ['gluteus_medius', 'gluteus_minimus'], typ: 'sym', de: '„Es tut seitlich an der Hüfte weh, vor allem wenn ich nachts auf dieser Seite liege.“', tr: 'Kalçanın yan tarafında ağrı, özellikle o tarafa yatınca' },
  { id: 'gmed-sym2', m: ['gluteus_medius'], typ: 'sym', de: '„Beim Gehen kippt mein Becken zur anderen Seite ab, ich watschle.“', tr: 'Yürürken pelvis karşı tarafa düşüyor (ördek yürüyüşü)' },

  // ── M. gluteus minimus ──
  { id: 'gmin-sport', m: ['gluteus_minimus'], typ: 'sport', de: 'Laufen und Sportarten mit Richtungswechseln: stabilisiert zusammen mit dem M. gluteus medius, vorderer Teil dreht nach innen', tr: 'Koşu ve yön değiştirmeli sporlar: gluteus medius ile birlikte dengeler, ön kısmı içe döndürür' },
  { id: 'gmin-path', m: ['gluteus_minimus'], typ: 'path', de: 'Triggerpunkte in der tiefen Schicht mit Ausstrahlung ins Bein („Pseudo-Ischias“)', tr: 'Derin katmanda tetik noktalar, bacağa yayılan ağrı (yalancı siyatik)' },
  { id: 'gmin-sym', m: ['gluteus_minimus'], typ: 'sym', de: '„Tiefer Schmerz seitlich in der Hüfte, der außen am Bein hinunterzieht – nach langem Sitzen ist das Aufstehen schmerzhaft.“', tr: 'Kalçanın yanında derin ağrı, bacağın dışından aşağı yayılır; uzun oturduktan sonra kalkmak ağrılı' },

  // ── M. tensor fasciae latae ──
  { id: 'tfl-sport', m: ['tensor_fasciae_latae'], typ: 'sport', de: 'Laufen (vor allem bergab) und Radfahren: ständiges Beugen und Strecken des Knies unter Spannung des Tractus iliotibialis', tr: 'Koşu (özellikle yokuş aşağı) ve bisiklet: gergin iliotibial bantla sürekli diz hareketi' },
  { id: 'tfl-path1', m: ['tensor_fasciae_latae'], typ: 'path', de: 'Tractus-iliotibialis-Syndrom („Läuferknie“)', tr: 'İliotibial bant sendromu (koşucu dizi)' },
  { id: 'tfl-path2', m: ['tensor_fasciae_latae'], typ: 'path', de: 'Schnappende Hüfte (Coxa saltans externa): der Tractus springt über den Trochanter major; Verkürzung → Ober-Test positiv', tr: 'Atlayan kalça: bant trochanter major üzerinden atlar; kısalık → Ober testi pozitif' },
  { id: 'tfl-sym1', m: ['tensor_fasciae_latae'], typ: 'sym', de: '„Nach ein paar Kilometern Laufen sticht es außen am Knie, bergab ist es am schlimmsten.“', tr: 'Birkaç km koşudan sonra dizin dış tarafında batma, yokuş aşağı en kötü' },
  { id: 'tfl-sym2', m: ['tensor_fasciae_latae'], typ: 'sym', de: '„Außen an der Hüfte schnappt etwas, wenn ich das Bein beuge und strecke.“', tr: 'Bacağı büküp açarken kalçanın dışında bir şey atlıyor' },

  // ── M. piriformis ──
  { id: 'piri-sport', m: ['piriformis'], typ: 'sport', de: 'Langes Sitzen (Büro, Auto), Radfahren, Rudern und Laufen: Druck und Dauerspannung tief im Gesäß', tr: 'Uzun oturma (ofis, araba), bisiklet, kürek, koşu: kalçanın derininde baskı ve sürekli gerginlik' },
  { id: 'piri-path', m: ['piriformis'], typ: 'path', de: 'Engpasssyndrom tief im Gesäß: der Muskel reizt bzw. komprimiert den N. ischiadicus, der direkt unter ihm austritt', x: 'Piriformis-Syndrom', tr: 'Kalçanın derininde sıkışma sendromu: kas, hemen altından çıkan N. ischiadicus’u sıkıştırır' },
  { id: 'piri-sym1', m: ['piriformis'], typ: 'sym', de: '„Tief im Gesäß tut es weh und es zieht hinten das Bein hinunter – wie Ischias, aber mein Rücken ist in Ordnung.“', tr: 'Kalçanın derininde ağrı, bacağın arkasından aşağı çeker (siyatik gibi), bel sağlam' },
  { id: 'piri-sym2', m: ['piriformis'], typ: 'sym', de: '„Langes Sitzen halte ich nicht aus, manchmal kribbelt es bis in den Fuß.“', tr: 'Uzun oturamıyorum, bazen ayağa kadar karıncalanma' },
];

export const klinikOf = (mid) => KLINIK.filter((k) => k.m.includes(mid));
