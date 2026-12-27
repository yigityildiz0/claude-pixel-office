// Dokununca söylenenler: beş dilde, her dilin kendi söyleyişiyle (çeviri değil). Her sözün dar oda için kısası vardır.
import { dil } from './dil'
import type { OzelAn } from './esya-hareket'
import { KADRO_OZEL } from './maskotlar'
import type { HareketAdi, TurAdi } from './turler'

/** TR, EN, DE, ES, FR */
type Bes = readonly [string, string, string, string, string]
export type Soz = { h: HareketAdi; s: Bes; k: Bes }
export type Ruh = 'calisiyor' | 'bekliyor' | 'takildi' | 'bosta' | 'bitti' | 'patron'

const SIRA = { tr: 0, en: 1, de: 2, es: 3, fr: 4 } as const
export const dilde = (b: Bes): string => b[SIRA[dil()]]

const kahve: Soz = { h: 'kahve', s: ['Kahve molası!', 'Coffee break!', 'Kaffeepause!', '¡Pausa para el café!', 'Pause café !'], k: ['Kahve!', 'Coffee!', 'Kaffee!', '¡Café!', 'Café !'] }

export const SOZ: Readonly<Record<Ruh, readonly Soz[]>> = {
  calisiyor: [
    { h: 'selam', s: ['Selam! İş yolunda.', 'Hey! Going well.', 'Hi! Läuft gut.', '¡Hola! Va bien.', 'Salut ! Ça avance.'], k: ['Selam!', 'Hey!', 'Hi!', '¡Hola!', 'Salut !'] },
    { h: 'sus', s: ['Şşt, tam odaklandım.', 'Shh, I’m in the zone.', 'Pst, bin im Tunnel.', 'Chis, estoy a tope.', 'Chut, je suis lancé.'], k: ['Şşt!', 'Shh!', 'Pst!', '¡Chis!', 'Chut !'] },
    { h: 'gul', s: ['Gıdıklanıyorum!', 'That tickles!', 'Das kitzelt!', '¡Qué cosquillas!', 'Ça chatouille !'], k: ['Hihi!', 'Hihi!', 'Hihi!', '¡Jiji!', 'Hihi !'] },
    { h: 'asker', s: ['Emrin olur!', 'On it, chief!', 'Wird gemacht!', '¡A la orden!', 'À vos ordres !'], k: ['Tamam!', 'Aye!', 'Jawohl!', '¡Voy!', 'Oui !'] },
    { h: 'omuz', s: ['Az kaldı, söz.', 'Nearly there, promise.', 'Fast fertig, echt.', 'Ya casi, lo juro.', 'Presque fini, promis.'], k: ['Az kaldı', 'Nearly!', 'Gleich!', '¡Ya casi!', 'Presque !'] },
    { h: 'dans', s: ['Bu iş bende!', 'I’ve got this!', 'Das rocke ich!', '¡Pan comido!', 'Je gère !'], k: ['Bende!', 'Got it!', 'Klar!', '¡Hecho!', 'Je gère !'] },
    { h: 'sasir', s: ['Ay, ödüm koptu!', 'Whoa, you scared me!', 'Huch, hab ich mich erschreckt!', '¡Ay, qué susto!', 'Oh, tu m’as fait peur !'], k: ['Ay!', 'Whoa!', 'Huch!', '¡Ay!', 'Oh !'] },
  ],
  bekliyor: [
    { h: 'selam', s: ['Bir tek onayın eksik.', 'Just need your okay.', 'Fehlt nur dein Okay.', 'Solo falta tu sí.', 'Il me manque ton feu vert.'], k: ['Onay?', 'Okay?', 'Okay?', '¿Vale?', 'OK ?'] },
    { h: 'omuz', s: ['Acele yok, buradayım.', 'No rush, I’ll wait.', 'Kein Stress, ich warte.', 'Sin prisa, aquí sigo.', 'Pas de souci, j’attends.'], k: ['Buradayım', 'I’m here', 'Bin da', 'Aquí sigo', 'J’attends'] },
    { h: 'utan', s: ['Kapıda kaldım da…', 'Stuck at the door…', 'Steh vor der Tür…', 'Sigo en la puerta…', 'Je suis à la porte…'], k: ['Şey…', 'Um…', 'Äh…', 'Eh…', 'Euh…'] },
  ],
  takildi: [
    { h: 'ofla', s: ['Takıldım, bir el atsan?', 'Stuck. Lend a hand?', 'Ich hänge fest. Hilfst du?', 'Me atasqué. ¿Me ayudas?', 'Je bloque. Tu m’aides ?'], k: ['İmdat!', 'Help!', 'Hilfe!', '¡Ayuda!', 'À l’aide !'] },
    { h: 'utan', s: ['Şey… bir sorun çıktı.', 'Um… it went wrong.', 'Äh… lief schief.', 'Eh… algo falló.', 'Euh… ça a raté.'], k: ['Şey…', 'Um…', 'Äh…', 'Eh…', 'Euh…'] },
    { h: 'omuz', s: ['Ben de anlamadım ki.', 'Beats me, honestly.', 'Keine Ahnung, ehrlich.', 'Ni idea, de verdad.', 'Aucune idée, vraiment.'], k: ['Bilmem', 'Dunno', 'Tja', 'Ni idea', 'Bof'] },
  ],
  bosta: [
    { h: 'esne', s: ['Uykum gelmişti…', 'I was nodding off…', 'Fast eingenickt…', 'Me estaba durmiendo…', 'Je m’endormais…'], k: ['Hı?', 'Huh?', 'Hm?', '¿Eh?', 'Hein ?'] },
    kahve,
    { h: 'dans', s: ['Boş durmam, dans ederim.', 'Bored, so I dance.', 'Langeweile? Tanzen!', 'Me aburro y bailo.', 'Je m’ennuie, je danse.'], k: ['La la la', 'La la la', 'La la la', 'La la la', 'La la la'] },
    { h: 'selam', s: ['İş varsa hazırım.', 'Ready when you are.', 'Bereit, sag Bescheid.', 'Listo para lo que sea.', 'Prêt quand tu veux.'], k: ['Hazırım', 'Ready!', 'Bereit!', '¡Listo!', 'Prêt !'] },
  ],
  bitti: [
    { h: 'kutla', s: ['Bitti, hem de tertemiz!', 'Done, squeaky clean!', 'Fertig, blitzsauber!', '¡Listo y reluciente!', 'Fini, nickel !'], k: ['Bitti!', 'Done!', 'Fertig!', '¡Hecho!', 'Fini !'] },
    { h: 'alkis', s: ['Bir alkışı hak ettik.', 'We earned a clap.', 'Applaus verdient!', '¡Un aplauso, venga!', 'Ça mérite un bravo !'], k: ['Bravo!', 'Bravo!', 'Bravo!', '¡Bravo!', 'Bravo !'] },
    { h: 'utan', s: ['Abartma, işimiz bu.', 'Stop, I’m blushing.', 'Ach, hör auf…', 'No es para tanto.', 'Arrête, je rougis.'], k: ['Yok canım', 'Aww', 'Ach…', 'Anda ya', 'Oh…'] },
    kahve,
  ],
  patron: [
    { h: 'asker', s: ['Ekip bende, merak etme.', 'The team’s in hand.', 'Das Team läuft.', 'El equipo va bien.', 'L’équipe est lancée.'], k: ['Tamamdır', 'All good', 'Läuft', 'Todo bien', 'Ça roule'] },
    { h: 'omuz', s: ['Asıl patron sensin.', 'You’re the real boss.', 'Der Boss bist du.', 'El jefe eres tú.', 'Le vrai chef, c’est toi.'], k: ['Buyur?', 'Yes?', 'Ja?', '¿Sí?', 'Oui ?'] },
    { h: 'gul', s: ['Tacım düşecek!', 'Mind the crown!', 'Vorsicht, die Krone!', '¡Cuidado, la corona!', 'Attention, ma couronne !'], k: ['Tacım!', 'My crown!', 'Krone!', '¡Corona!', 'Hé !'] },
    kahve,
  ],
}

/** Her maskotun kendi sözü: ötekilerin arasına karışır. */
export const TUR_SOZU: Readonly<Record<TurAdi, Soz>> = {
  // karakteri kadroya göre değişenler kendi dosyasından konuşur
  ...KADRO_OZEL.soz,
  argon: { h: 'kutla', s: ['Yerçekimi mi? O ne?', 'Gravity? What’s that?', 'Schwerkraft? Nie gehört.', '¿Gravedad? ¿Qué es eso?', 'La gravité ? Connais pas.'], k: ['Uuuç!', 'Whee!', 'Hui!', '¡Uy!', 'Hop !'] },
  deepseek: { h: 'kutla', s: ['Derinlere dalıyorum!', 'Diving deep!', 'Ab in die Tiefe!', '¡Me sumerjo!', 'Je plonge !'], k: ['Fışş!', 'Splash!', 'Platsch!', '¡Splash!', 'Plouf !'] },
  glm: { h: 'asker', s: ['Taş gibi sağlamım.', 'Solid as a rock.', 'Hart wie Stein.', 'Firme como una roca.', 'Solide comme un roc.'], k: ['Güm!', 'Thud!', 'Bumm!', '¡Pum!', 'Boum !'] },
  qwen: { h: 'omuz', s: ['Hu huu, gece benim.', 'Hoot, the night is mine.', 'Uhu, die Nacht ist mein.', 'Uh uh, la noche es mía.', 'Hou hou, la nuit est à moi.'], k: ['Hu huu!', 'Hoot!', 'Uhu!', '¡Uh uh!', 'Hou hou !'] },
  kimi: { h: 'ofla', s: ['Biraz hilal olayım.', 'Crescent mode on.', 'Kurz mal Halbmond.', 'Me pongo en luna nueva.', 'Je passe en croissant.'], k: ['Işıl!', 'Glow!', 'Schimmer!', '¡Brillo!', 'Lueur !'] },
  grok: { h: 'kutla', s: ['Kalkışa üç, iki, bir…', 'Liftoff in three, two…', 'Start in drei, zwei…', 'Despegue en tres, dos…', 'Décollage : trois, deux…'], k: ['Vuuş!', 'Whoosh!', 'Wusch!', '¡Fiuu!', 'Vroum !'] },
  llama: { h: 'gul', s: ['Tükürmem, söz.', 'I won’t spit, promise.', 'Ich spucke nicht, Ehrenwort.', 'No escupo, lo prometo.', 'Je ne crache pas, promis.'], k: ['Mee!', 'Hum!', 'Määh!', '¡Mee!', 'Mêê !'] },
}

/** Kırbaç değince: önce irkilir, sonra hızlanır (ya da itiraz eder). */
export const KIRBAC_SOZU: Readonly<Record<Ruh, readonly Soz[]>> = {
  calisiyor: [
    { h: 'hizli', s: ['Hemen, hemen!', 'Right away!', 'Sofort, sofort!', '¡Ya voy, ya voy!', 'Tout de suite !'], k: ['Hemen!', 'Now!', 'Sofort!', '¡Ya!', 'Oui, oui !'] },
    { h: 'hizli', s: ['Tamam, hızlandım!', 'Okay, speeding up!', 'Schon gut, ich eile!', '¡Vale, acelero!', 'D’accord, j’accélère !'], k: ['Tamam!', 'Okay!', 'Ja, ja!', '¡Vale!', 'OK !'] },
  ],
  bekliyor: [{ h: 'omuz', s: ['Ben değil, sen bekletiyorsun!', 'I’m waiting on you!', 'Ich warte auf dich!', '¡Te espero a ti!', 'C’est toi que j’attends !'], k: ['Sen de!', 'You too!', 'Du auch!', '¡Y tú!', 'Et toi !'] }, { h: 'irkil', s: ['Onaylarsan uçarım!', 'Say yes and I’ll fly!', 'Ein Ja, und ich fliege!', '¡Di que sí y vuelo!', 'Dis oui et je file !'], k: ['Onay!', 'Say yes!', 'Sag Ja!', '¡Di sí!', 'Dis oui !'] }],
  takildi: [{ h: 'ofla', s: ['Vurma, zaten takıldım.', 'Easy, I’m stuck already.', 'Lass, ich hänge schon fest.', 'No me pegues, me atasqué.', 'Pitié, je bloque déjà.'], k: ['Vurma!', 'Easy!', 'Aua!', '¡Ay!', 'Aïe !'] }, { h: 'utan', s: ['Yardım et, vurma!', 'Help me, don’t whip me!', 'Hilf mir lieber!', '¡Ayúdame, no me pegues!', 'Aide-moi plutôt !'], k: ['İmdat!', 'Help!', 'Hilfe!', '¡Ayuda!', 'À l’aide !'] }],
  bosta: [{ h: 'asker', s: ['Uyumuyordum, valla!', 'I wasn’t asleep!', 'Ich hab nicht geschlafen!', '¡No dormía, eh!', 'Je ne dormais pas !'], k: ['Hazır!', 'Ready!', 'Bereit!', '¡Listo!', 'Prêt !'] }, { h: 'omuz', s: ['İş ver, yapayım!', 'Give me work, then!', 'Dann gib mir Arbeit!', '¡Pues dame trabajo!', 'Donne-moi du boulot !'], k: ['İş ver!', 'Got work?', 'Arbeit?', '¿Curro?', 'Du taf ?'] }],
  bitti: [{ h: 'omuz', s: ['Ama ben bitirdim!', 'But I’m done!', 'Ich bin doch fertig!', '¡Si ya terminé!', 'Mais j’ai fini !'], k: ['Bitti ya!', 'I’m done!', 'Fertig!', '¡Ya está!', 'Fini !'] }, { h: 'irkil', s: ['Mesaim bitti, insaf!', 'I’m off the clock!', 'Ich hab Feierabend!', '¡Ya salí del curro!', 'J’ai fini ma journée !'], k: ['İnsaf!', 'Mercy!', 'Gnade!', '¡Piedad!', 'Pitié !'] }],
  patron: [
    { h: 'hizli', s: ['Patrona da mı? Peki, peki!', 'Even the boss? Fine!', 'Auch der Chef? Na gut!', '¿Hasta al jefe? ¡Vale!', 'Même le chef ? Bon !'], k: ['Peki!', 'Fine!', 'Na gut!', '¡Vale!', 'Bon !'] },
    { h: 'omuz', s: ['Kırbaç benim fikrimdi!', 'The whip was my idea!', 'Die Peitsche war meine Idee!', '¡El látigo fue idea mía!', 'Le fouet, c’était mon idée !'], k: ['Fikrimdi!', 'My idea!', 'Meine Idee!', '¡Idea mía!', 'Mon idée !'] },
    { h: 'asker', s: ['Emredersin, büyük patron!', 'Yes, big boss!', 'Jawohl, Oberchef!', '¡A la orden, jefazo!', 'À vos ordres, grand chef !'], k: ['Emret!', 'Yes, boss!', 'Jawohl!', '¡A la orden!', 'Oui, chef !'] },
    { h: 'utan', s: ['Ekibin önünde yapma ya!', 'Not in front of the team!', 'Nicht vor dem Team!', '¡Delante del equipo no!', 'Pas devant l’équipe !'], k: ['Yapma ya!', 'Not here!', 'Nicht hier!', '¡Aquí no!', 'Pas ici !'] },
    { h: 'sasir', s: ['Tacım titredi!', 'My crown wobbled!', 'Meine Krone hat gewackelt!', '¡Me tembló la corona!', 'Ma couronne a tremblé !'], k: ['Tacım!', 'My crown!', 'Meine Krone!', '¡Mi corona!', 'Ma couronne !'] },
    { h: 'gul', s: ['Gıdıklandım!', 'That tickles!', 'Das kitzelt!', '¡Qué cosquillas!', 'Ça chatouille !'], k: ['Hi hi!', 'Tee-hee!', 'Hihi!', '¡Ji, ji!', 'Hi hi !'] },
    { h: 'hizli', s: ['Dağıtıyorum, dağıtıyorum!', 'Delegating, delegating!', 'Ich verteile ja schon!', '¡Ya reparto, ya reparto!', 'Je délègue, je délègue !'], k: ['Hemen!', 'Now!', 'Sofort!', '¡Ya!', 'Oui, oui !'] },
  ],
}

/** Gizli sürprizler (listesi .plan klasöründe). */
export const PES: Soz = { h: 'dans', s: ['Tamam, sen kazandın!', 'Okay, you win!', 'Na gut, du gewinnst!', '¡Vale, tú ganas!', 'Bon, tu as gagné !'], k: ['Pes!', 'You win!', 'Du siegst!', '¡Ganas!', 'Gagné !'] }
export const ISTIFA: Soz = { h: 'ofla', s: ['İstifa ediyorum! …Şaka.', 'I quit! …Kidding.', 'Ich kündige! …Scherz.', '¡Dimito! …Es broma.', 'Je démissionne ! …Je blague.'], k: ['Şaka!', 'Kidding!', 'Scherz!', '¡Broma!', 'Je blague'] }
export const TACIM: Soz = { h: 'sasir', s: ['Eyvah, tacım düştü!', 'Oh no, my crown!', 'O nein, meine Krone!', '¡Ay, mi corona!', 'Oh non, ma couronne !'], k: ['Eyvah!', 'Oh no!', 'O nein!', '¡Ay!', 'Oh non !'] }
/** Eşyaya art arda dokununca çıkan anların sözü. */
export const OZEL_SOZ: Readonly<Record<OzelAn, Bes>> = {
  penguen: ['Kapıyı kapat, üşüyorum!', 'Shut the door, brr!', 'Tür zu, es zieht!', '¡Cierra, que hace frío!', 'Ferme, j’ai froid !'],
  denizalti: ['Periskop yukarı!', 'Up periscope!', 'Sehrohr ausfahren!', '¡Arriba periscopio!', 'Périscope !'],
  kelebek: ['Bak, misafir geldi.', 'Look, a visitor.', 'Schau, Besuch.', 'Mira, una visita.', 'Tiens, une visite.'],
  kapatac: ['Kapatıp açtın mı?', 'Tried off and on again?', 'Schon neu gestartet?', '¿Apagar y encender?', 'Éteindre et rallumer ?'],
  rekor: ['Yeni rekor!', 'New high score!', 'Neuer Rekord!', '¡Nuevo récord!', 'Nouveau record !'],
  gecit: ['Burayı görmedin, tamam mı?', 'You saw nothing, okay?', 'Du hast nichts gesehen, ja?', 'Aquí no has visto nada.', 'Tu n’as rien vu, hein ?'],
  fare: ['Peynir benimdi!', 'That cheese was mine!', 'Der Käse war meiner!', '¡Ese queso era mío!', 'C’était mon fromage !'],
  balik: ['Bardağımda balık var.', 'There’s a fish in here.', 'Da schwimmt ein Fisch.', 'Aquí hay un pez.', 'Il y a un poisson.'],
  gok: ['İyi yolculuklar!', 'Safe travels!', 'Gute Reise!', '¡Buen viaje!', 'Bon voyage !'],
  guguk: ['Guguk! Guguk!', 'Cuckoo! Cuckoo!', 'Kuckuck! Kuckuck!', '¡Cucú! ¡Cucú!', 'Coucou ! Coucou !'],
  pizza: ['Pizza geldi!', 'Pizza’s here!', 'Pizza ist da!', '¡Llegó la pizza!', 'La pizza est là !'],
  kedi: ['Asıl patron benim.', 'I’m the real boss.', 'Der Boss bin ich.', 'Aquí mando yo.', 'Le chef, c’est moi.'],
}
export const HAVALI: Bes = ['Havalı, değil mi?', 'Cool, right?', 'Cool, oder?', 'Mola, ¿eh?', 'Classe, non ?']

/** Kırbaç eşyada şaklayınca: önce eşyanın kendi sözü, sonra hepsinin ortak sözleri. */
export const ESYA_KIRBAC: Readonly<Record<string, Bes>> = {
  mutfak: ['Kahve köpürdü!', 'Extra foam!', 'Extra Schaum!', '¡Más espuma!', 'Ça mousse !'],
  toplanti: ['Toplantı bitti!', 'Meeting over!', 'Meeting vorbei!', '¡Reunión terminada!', 'Réunion finie !'],
  arsiv: ['Tozum uçtu!', 'There goes the dust!', 'Weg ist der Staub!', '¡Adiós, polvo!', 'Adieu, la poussière !'],
  bahce: ['Yaprağım titredi!', 'My leaves shook!', 'Meine Blätter zittern!', '¡Me tiemblan las hojas!', 'Mes feuilles tremblent !'],
  sunucu: ['Bip! Hızlandım say.', 'Beep! Faster, I swear.', 'Piep! Schon schneller.', '¡Bip! Ya voy más rápido.', 'Bip ! Plus vite, promis.'],
  oyun: ['Çift puan!', 'Double points!', 'Doppelte Punkte!', '¡Puntos dobles!', 'Points doublés !'],
  kapi: ['Kapıyı çalsan yeterdi!', 'You could just knock!', 'Klopfen hätte gereicht!', '¡Bastaba con llamar!', 'Il suffisait de frapper !'],
  bekleyen: ['Sıradaki, koşarak!', 'Next one, on the double!', 'Der Nächste, im Laufschritt!', '¡El siguiente, corriendo!', 'Au suivant, en courant !'],
  yolda: ['Koşuyorum zaten!', 'I’m already running!', 'Ich renne ja schon!', '¡Ya voy corriendo!', 'Je cours déjà !'],
  depo: ['Hak böyle artmaz!', 'That won’t add allowance!', 'So wächst das Limit nicht!', '¡Así no sube el cupo!', 'Le quota n’augmente pas !'],
  su: ['Köpüklü su oldu!', 'Sparkling water now!', 'Jetzt mit Kohlensäure!', '¡Ahora con gas!', 'De l’eau pétillante !'],
  pencere: ['Kuşlar kaçtı!', 'The birds flew off!', 'Die Vögel sind weg!', '¡Se fueron los pájaros!', 'Les oiseaux ont fui !'],
  saat: ['Zaman hızlanmaz!', 'Time won’t speed up!', 'Die Zeit eilt nicht!', '¡El tiempo no corre más!', 'Le temps ne presse pas !'],
  takvim: ['Hafta yine yedi gün!', 'Still seven days a week!', 'Bleibt bei sieben Tagen!', '¡Siguen siendo siete días!', 'Toujours sept jours !'],
  tahta: ['Kalemim düştü!', 'Dropped my marker!', 'Mein Stift fiel runter!', '¡Se me cayó el rotulador!', 'Mon feutre est tombé !'],
  akvaryum: ['Balıklar alkışlıyor!', 'The fish are clapping!', 'Die Fische klatschen!', '¡Los peces aplauden!', 'Les poissons applaudissent !'],
  koltuk: ['Yaylarım zıpladı!', 'My springs jumped!', 'Meine Federn hüpfen!', '¡Saltaron mis muelles!', 'Mes ressorts ont sauté !'],
  kedi: ['Miyav! Oyuncak mı o?', 'Meow! Is that a toy?', 'Miau! Ein Spielzeug?', '¡Miau! ¿Es un juguete?', 'Miaou ! Un jouet ?'],
}
export const ESYA_ORTAK: readonly Bes[] = [
  ['Şak! Toz kalktı.', 'Crack! Dust everywhere.', 'Zack! Alles staubt.', '¡Zas! Qué polvareda.', 'Clac ! Quelle poussière.'],
  ['Ben sadece eşyayım!', 'I’m only furniture!', 'Ich bin nur ein Möbel!', '¡Solo soy un mueble!', 'Je ne suis qu’un meuble !'],
]

/** Eşyaya dokununca: ortak odalar, dam, kapı, asansör, depolar, kamyon; her birinin iki sözü var. */
export const ESYA_SOZU = {
  mutfak: [['Kahve taze.', 'Coffee’s fresh.', 'Kaffee ist frisch.', 'Café recién hecho.', 'Café tout frais.'], ['Son kurabiye benim!', 'Last cookie’s mine!', 'Der letzte Keks: meiner!', '¡La última galleta, mía!', 'Le dernier biscuit : à moi !']],
  toplanti: [['Toplantı yok, oh.', 'No meetings. Bliss.', 'Kein Meeting. Herrlich.', 'Sin reuniones. Gloria.', 'Pas de réunion. Le rêve.'], ['Bu e-posta olabilirdi.', 'This could be an email.', 'Eine E-Mail hätte gereicht.', 'Bastaba un correo.', 'Un mail aurait suffi.']],
  arsiv: [['Hepsi yerli yerinde.', 'All filed away.', 'Alles sortiert.', 'Todo en su sitio.', 'Tout est rangé.'], ['Hapşu! Toz almış.', 'Achoo! Dusty.', 'Hatschi! Staubig.', '¡Achís! Cuánto polvo.', 'Atchoum ! La poussière.']],
  bahce: [['Çiçekler sulandı.', 'Plants are watered.', 'Pflanzen gegossen.', 'Plantas regadas.', 'Plantes arrosées.'], ['Mis gibi!', 'Smells lovely!', 'Duftet herrlich!', '¡Qué bien huele!', 'Ça sent bon !']],
  sunucu: [['Vın vın, hepsi yeşil.', 'Humming, all green.', 'Surrt, alles grün.', 'Zumbando, todo verde.', 'Ça ronronne, tout vert.'], ['Burası biraz sıcak.', 'Warm in here.', 'Warm hier drin.', 'Qué calor hace aquí.', 'Il fait chaud ici.']],
  oyun: [['Önce iş, sonra oyun.', 'Work first, play later.', 'Erst die Arbeit!', 'Primero el trabajo.', 'Le travail d’abord.'], ['Rekor hâlâ patronda.', 'The boss holds the record.', 'Der Chef hält den Rekord.', 'El récord es del jefe.', 'Le record est au chef.']],
  kapi: [['Tık tık! Kimse yok.', 'Knock knock! Nobody.', 'Klopf, klopf! Keiner da.', '¡Toc, toc! No hay nadie.', 'Toc toc ! Personne.'], ['Buyurun, açık!', 'Come in, it’s open!', 'Herein, ist offen!', '¡Pase, está abierto!', 'Entrez, c’est ouvert !']],
  // bu bölge yalnız bankoda kimse yokken vardır: bekleyen varmış gibi konuşmaz
  bekleyen: [['Şimdilik sıra yok.', 'No line right now.', 'Gerade keine Schlange.', 'Ahora no hay cola.', 'Personne pour l’instant.'], ['Onay isteyen buraya gelir.', 'Approvals wait here.', 'Hier wartet, wer Okay braucht.', 'Aquí se piden permisos.', 'Ici, on attend ton accord.']],
  yolda: [['Yolda, geliyor.', 'On the way.', 'Kommt gleich.', 'Está en camino.', 'En chemin.'], ['Birazdan burada.', 'Here in a sec.', 'Gleich da.', 'Llega enseguida.', 'Il arrive.']],
  depo: [['Kasalar sayıldı, tamam.', 'Crates counted, all good.', 'Kisten gezählt, passt.', 'Cajas contadas, todo bien.', 'Caisses comptées, c’est bon.'], ['Ağır bunlar!', 'These are heavy!', 'Ganz schön schwer!', '¡Cómo pesan!', 'C’est lourd !']],
  su: [['Şırıl şırıl.', 'Drip, drop.', 'Plitsch, platsch.', 'Plin, plin.', 'Plic, ploc.'], ['Hafızam burada.', 'My memory!', 'Mein Gedächtnis!', '¡Mi memoria!', 'Ma mémoire !']],
  pencere: [['Hava güzelmiş.', 'Nice out there.', 'Schön da draußen.', 'Qué buen día hace.', 'Il fait bon dehors.'], ['Bir kuş geçti!', 'A bird flew by!', 'Da flog ein Vogel!', '¡Pasó un pájaro!', 'Un oiseau est passé !']],
  saat: [['Tik tak, tik tak.', 'Tick tock, tick tock.', 'Tick, tack, tick, tack.', 'Tic, tac, tic, tac.', 'Tic tac, tic tac.'], ['Zaman su gibi!', 'Time flies!', 'Wie die Zeit vergeht!', '¡Cómo vuela el tiempo!', 'Le temps file !']],
  takvim: [['Bayrak: hakkın bittiği gün.', 'The flag marks when it runs out.', 'Die Fahne: dann ist Schluss.', 'La bandera: cuando se agota.', 'Le drapeau : fin du quota.'], ['Haftayı işaretledim.', 'The week is marked.', 'Die Woche ist markiert.', 'La semana está marcada.', 'La semaine est cochée.']],
  tahta: [['Plan ortada, buyurun.', 'Here’s the plan.', 'Hier ist der Plan.', 'Aquí está el plan.', 'Voici le plan.'], ['Bir kutu daha işaretlendi!', 'Another box ticked!', 'Wieder ein Haken!', '¡Otra casilla marcada!', 'Encore une case cochée !']],
  akvaryum: [['Blup blup.', 'Blub blub.', 'Blubb, blubb.', 'Glu, glu.', 'Bloup bloup.'], ['Balıklar da çalışıyor.', 'The fish are working too.', 'Die Fische arbeiten auch.', 'Los peces también trabajan.', 'Les poissons bossent aussi.']],
  koltuk: [['Yumuşacık.', 'So soft.', 'So weich.', 'Qué blandito.', 'Tout doux.'], ['Kısa bir mola?', 'Quick break?', 'Kurze Pause?', '¿Un descansito?', 'Une petite pause ?']],
  kedi: [['Miyav!', 'Meow!', 'Miau!', '¡Miau!', 'Miaou !'], ['Mırrr…', 'Purrr…', 'Schnurr…', 'Prrr…', 'Ronron…']],
} as const satisfies Record<string, readonly [Bes, Bes]>
