// Almanca, İspanyolca ve Fransızca: satır başına `İngilizce|Almanca|İspanyolca|Fransızca`. Anahtar İngilizce sözdür
// (Türkçe söz önce İngilizcesine, oradan bu tabloya gider); burada olmayan söz İngilizce görünür. İçinde sayı ya da ad
// geçen cümleler yerinde, beş dilde yazılır (dil.ts → sec).
const TABLO = `
Claude Office|Claude-Büro|Oficina de Claude|Bureau de Claude
General|Allgemein|General|Général
Context|Kontext|Contexto|Contexte
Motion: on|Bewegung: an|Movimiento: sí|Animations : oui
Motion: off|Bewegung: aus|Movimiento: no|Animations : non
Refresh|Aktualisieren|Actualizar|Actualiser
Calculate now|Jetzt berechnen|Calcular ahora|Calculer
Office|Büro|Oficina|Bureau
Meters|Zähler|Medidores|Compteurs
Settings|Einstellungen|Ajustes|Réglages
Size|Größe|Tamaño|Taille
Language|Sprache|Idioma|Langue
Team|Team|Equipo|Équipe
Open|Öffnen|Abrir|Ouvrir
Cost|Kosten|Coste|Coût
Prices|Preise|Precios|Tarifs
Limits left|Verbleibendes Limit|Cupo restante|Quota restant
API equivalent, USD|API-Gegenwert, USD|Equivalente en API, USD|Équivalent API, USD
This chat|Dieser Chat|Este chat|Cette discussion
Today (all Claude)|Heute (alles von Claude)|Hoy (todo Claude)|Aujourd’hui (tout Claude)
This week|Diese Woche|Esta semana|Cette semaine
This month|Dieser Monat|Este mes|Ce mois-ci
engine estimate|Schätzung der App|estimación del motor|estimation du moteur
local count|lokal gezählt|cálculo local|calcul local
measuring the pace|Tempo wird gemessen|midiendo el ritmo|rythme en cours de mesure
memory|Speicher|memoria|mémoire
skill|Skill|habilidad|compétence
Largest|Größte|Mayores|Plus gros
not being used now|gerade nicht genutzt|sin uso ahora|pas utilisé
renewal time unknown|Erneuerung unbekannt|renovación desconocida|renouvellement inconnu
run /context for the exact count|genaue Zahl mit /context|cifra exacta con /context|chiffre exact avec /context
starts with the first message|beginnt mit der ersten Nachricht|empieza con el primer mensaje|démarre au premier message
Scanning the logs…|Protokolle werden gelesen…|Leyendo los registros…|Lecture des journaux…
No plan figures yet.|Noch keine Plandaten.|Aún no hay datos del plan.|Pas encore de données du forfait.
Working out the breakdown: a local estimate, it spends no tokens.|Aufschlüsselung läuft: lokale Schätzung, kostet keine Tokens.|Calculando el desglose: estimación local, no gasta tokens.|Répartition en cours : estimation locale, aucun token dépensé.
What the same tokens would cost at API list prices; not what your subscription charges.|So viel würden dieselben Tokens zum API-Listenpreis kosten; nicht dein Abopreis.|Lo que costarían esos tokens a precio de API; no es lo que paga tu suscripción.|Ce que coûteraient ces tokens au tarif API ; pas le prix de ton abonnement.
The log scan did not run (it needs Node.js): the week and chat figures may be missing; Kadran data is shown where there is any.|Die Protokolle ließen sich nicht lesen (Node.js nötig): Wochen- und Chatwerte können fehlen; vorhandene Kadran-Daten werden gezeigt.|No se pudieron leer los registros (hace falta Node.js): pueden faltar la semana y el chat; se muestran los datos de Kadran si los hay.|Lecture des journaux impossible (Node.js requis) : la semaine et la discussion peuvent manquer ; les données Kadran s’affichent s’il y en a.
A model is not in the price table yet: priced like the nearest version.|Ein Modell fehlt in der Preistabelle: Preis der nächsten Version.|Un modelo no está en la tabla de precios: se usa la versión más cercana.|Un modèle manque dans la grille : tarif de la version la plus proche.
Opens the Claude Office pane: who is doing what, who is stuck, who waits for you.|Öffnet das Claude-Büro: wer woran arbeitet, wer festhängt, wer auf dich wartet.|Abre la oficina de Claude: quién hace qué, quién se atascó, quién te espera.|Ouvre le bureau de Claude : qui fait quoi, qui bloque, qui t’attend.
The Claude Office pane is open.|Das Claude-Büro ist offen.|La oficina de Claude está abierta.|Le bureau de Claude est ouvert.
Everyone is waiting for this|Alle warten darauf|Todos esperan esto|Tout le monde attend ça
The boss is working alone|Der Chef arbeitet allein|El jefe trabaja solo|Le chef travaille seul
The office is quiet|Im Büro ist es ruhig|La oficina está tranquila|Le bureau est calme
Take the whip|Peitsche nehmen|Coger el látigo|Prendre le fouet
Put the whip back|Peitsche weglegen|Dejar el látigo|Reposer le fouet
Whip|Peitsche|Látigo|Fouet
Tell it to hurry|Sag: Tempo!|Dile que se dé prisa|Dis-lui d’accélérer
Click a character: just for fun, nothing goes to the model.|Klick eine Figur an: nur Spaß, nichts geht ans Modell.|Haz clic en un personaje: es un juego, nada va al modelo.|Clique sur un personnage : c’est pour rire, rien ne part au modèle.
Passed on. You can say it again in a minute.|Ausgerichtet. In einer Minute geht es wieder.|Dicho. Podrás repetirlo en un minuto.|C’est dit. Tu pourras le redire dans une minute.
In your message box: send it when you like.|Steht im Eingabefeld: Du schickst es ab.|Está en tu cuadro de mensaje: envíalo tú.|C’est dans ta zone de message : à toi d’envoyer.
Could not pass it on just now.|Ging gerade nicht.|Ahora no se pudo decir.|Impossible pour l’instant.
Nobody is working right now.|Gerade arbeitet niemand.|Ahora no trabaja nadie.|Personne ne travaille pour l’instant.
<1m|<1 min|<1 min|<1 min
{s}s|{s} s|{s} s|{s} s
{m}m|{m} min|{m} min|{m} min
{m}m {s}s|{m} min {s} s|{m} min {s} s|{m} min {s} s
{h}h {m}m|{h} h {m} min|{h} h {m} min|{h} h {m} min
{d}d {h}h|{d} T {h} h|{d} d {h} h|{d} j {h} h
in Claude {p}|in Claude {p}|en Claude {p}|dans Claude {p}
5-hour|5 Stunden|5 horas|5 heures
Weekly|Woche|Semana|Semaine
Weekly · {m}|Woche · {m}|Semana · {m}|Semaine · {m}
Spend|Ausgaben|Gasto|Dépenses
unknown|unbekannt|desconocido|inconnu
critical|kritisch|crítico|critique
caution|Vorsicht|atención|attention
fine|gut|bien|bien
Working|Arbeitet|Trabajando|Au travail
working|arbeitet|trabajando|au travail
Idle|Frei|Libre|Libre
idle|frei|libre|libre
Done|Fertig|Listo|Terminé
done|fertig|listo|terminé
Stuck|Hängt fest|Atascado|Bloqué
stuck|hängt|atascado|bloqué
retrying|neuer Versuch|reintentando|nouvel essai
waiting|wartet|espera|attend
leaving|geht|se va|s’en va
Leaving|Geht|Se va|S’en va
stopped|gestoppt|detenido|arrêté
Stopped|Gestoppt|Detenido|Arrêté
Stopped.|Gestoppt.|Detenido.|Arrêté.
Time is up|Zeit abgelaufen|Se acabó el tiempo|Temps écoulé
Went quiet|Verstummt|Se quedó callado|Plus de nouvelles
Finished|Beendet|Terminado|Terminé
at the door|an der Tür|en la puerta|à la porte
needs you|braucht dich|te necesita|a besoin de toi
tidying up|räumt auf|ordenando|range
left|übrig|queda|restant
Using|Nutzt|Usa|Utilise
Searching|Sucht|Buscando|Cherche
Has a question|Hat eine Frage|Tiene una pregunta|A une question
Needs permission|Braucht Erlaubnis|Pide permiso|Veut une permission
Plan to approve|Plan freigeben|Plan por aprobar|Plan à valider
Asks for your permission|Bittet um deine Erlaubnis|Pide tu permiso|Demande ta permission
Waiting for your answer|Wartet auf deine Antwort|Espera tu respuesta|Attend ta réponse
Waiting for you to approve its plan|Wartet auf dein Okay zum Plan|Espera que apruebes su plan|Attend que tu valides son plan
Waiting for you to approve the plan|Wartet auf dein Okay zum Plan|Espera que apruebes el plan|Attend que tu valides le plan
Waiting for you|Wartet auf dich|Te espera|T’attend
Waiting for your approval|Wartet auf dein Okay|Espera tu visto bueno|Attend ton accord
Waiting for your approval!|Wartet auf dein Okay!|¡Espera tu visto bueno!|Attend ton accord !
waiting for your approval|wartet auf dein Okay|espera tu visto bueno|attend ton accord
Waiting for permission|Wartet auf Erlaubnis|Espera permiso|Attend la permission
Waiting for an answer|Wartet auf Antwort|Espera respuesta|Attend une réponse
Approval pending|Freigabe offen|Aprobación pendiente|Accord en attente
Answer pending|Antwort offen|Respuesta pendiente|Réponse en attente
Approval|Freigabe|Aprobación|Accord
Permission denied|Erlaubnis verweigert|Permiso denegado|Permission refusée
Not allowed|Nicht erlaubt|No permitido|Non autorisé
Not responding|Antwortet nicht|No responde|Ne répond pas
Tool error|Werkzeugfehler|Error de herramienta|Erreur d’outil
The tool failed|Werkzeug versagt|Falló la herramienta|L’outil a échoué
A tool failed|Ein Werkzeug versagt|Falló una herramienta|Un outil a échoué
Something went wrong|Etwas ging schief|Algo salió mal|Un souci est survenu
A problem came up|Es gab ein Problem|Surgió un problema|Un problème est survenu
A problem came up…|Es gab ein Problem…|Surgió un problema…|Un problème est survenu…
An error occurred.|Ein Fehler ist aufgetreten.|Hubo un error.|Une erreur est survenue.
Error|Fehler|Error|Erreur
Got an error|Fehler bekommen|Dio error|Erreur rencontrée
Hit an error|Fehler bekommen|Dio error|Erreur rencontrée
Fell with an error|Mit Fehler gestoppt|Cayó con un error|Tombé sur une erreur
I fell with an error|Mit Fehler gestoppt|Caí con un error|Tombé sur une erreur
Dropped with an error|Mit Fehler gestoppt|Cayó con un error|Tombé sur une erreur
Rate limited|Tempolimit|Límite de ritmo|Débit limité
Rate limited: waiting in line|Tempolimit: wartet in der Schlange|Límite de ritmo: en la cola|Débit limité : dans la file
Rate limit: waiting in line|Tempolimit: wartet in der Schlange|Límite de ritmo: en la cola|Débit limité : dans la file
Waiting in line|In der Schlange|En la cola|Dans la file
Next|Als Nächstes|Siguiente|Ensuite
Timed out|Zeit überschritten|Tiempo agotado|Délai dépassé
Command timed out|Befehl zu langsam|Comando sin respuesta|Commande trop longue
The command timed out|Befehl zu langsam|Comando sin respuesta|Commande trop longue
The command stopped|Befehl gestoppt|Comando detenido|Commande arrêtée
Command stalled|Befehl hängt|Comando atascado|Commande figée
Overloaded|Überlastet|Saturado|Surchargé
Too crowded|Zu voll|Demasiada gente|Trop de monde
Stopped by the load|Von der Last gestoppt|Parado por saturación|Arrêté par la charge
Stopped by load|Von der Last gestoppt|Parado por saturación|Arrêté par la charge
Network down|Netz weg|Sin red|Réseau coupé
Network dropped|Netz weg|Se cayó la red|Réseau coupé
Connection lost|Verbindung weg|Conexión perdida|Connexion perdue
Line dropped|Leitung weg|Línea caída|Ligne coupée
Line closed|Leitung zu|Línea cerrada|Ligne fermée
Tool line dropped|Werkzeugleitung weg|Cayó la herramienta|Outil déconnecté
The server failed|Server gestört|Falló el servidor|Serveur en panne
Server error|Serverfehler|Error del servidor|Erreur serveur
Repeat loop|Dreht sich im Kreis|En bucle|Tourne en rond
Repeated error|Fehler wiederholt sich|Error repetido|Erreur répétée
Recovered|Wieder da|Recuperado|Rétabli
Subagent silent|Unteragent schweigt|Subagente callado|Sous-agent muet
Subagent did not return|Unteragent kam nicht zurück|El subagente no volvió|Sous-agent pas revenu
Out of credit|Guthaben leer|Sin crédito|Plus de crédit
Credit ran out|Guthaben leer|Se acabó el crédito|Plus de crédit
The till is empty|Die Kasse ist leer|La caja está vacía|La caisse est vide
Safe empty|Tresor leer|Caja vacía|Coffre vide
Request too large|Anfrage zu groß|Petición muy grande|Requête trop grande
Output limit|Ausgabelimit|Límite de salida|Limite de sortie
Output limit reached|Ausgabelimit erreicht|Límite de salida|Limite de sortie atteinte
Limit renewed|Limit erneuert|Cupo renovado|Quota renouvelé
Quota renewed|Limit erneuert|Cupo renovado|Quota renouvelé
Limit reached|Limit erreicht|Cupo agotado|Quota atteint
Quota full|Limit erreicht|Cupo agotado|Quota atteint
Weekly limit reached|Wochenlimit erreicht|Cupo semanal agotado|Quota hebdo atteint
Weekly quota used up|Wochenlimit erreicht|Cupo semanal agotado|Quota hebdo atteint
Weekly limit|Wochenlimit|Cupo semanal|Quota hebdo
Weekly quota|Wochenlimit|Cupo semanal|Quota hebdo
Answer cut off|Antwort abgebrochen|Respuesta cortada|Réponse coupée
The answer was cut off|Antwort abgebrochen|Respuesta cortada|Réponse coupée
The reply was cut short|Antwort abgebrochen|Respuesta cortada|Réponse coupée
Half a reply|Halbe Antwort|Media respuesta|Demi-réponse
Model changed|Modell gewechselt|Cambió el modelo|Modèle changé
Sign-in needed|Anmeldung nötig|Falta iniciar sesión|Connexion requise
Account locked|Konto gesperrt|Cuenta bloqueada|Compte bloqué
Invalid seal|Siegel ungültig|Sello no válido|Sceau invalide
Seal invalid|Siegel ungültig|Sello no válido|Sceau invalide
Wrong door|Falsche Tür|Puerta equivocada|Mauvaise porte
Context window full!|Kontext voll!|¡Contexto lleno!|Contexte plein !
Context overflow|Kontext übergelaufen|Contexto desbordado|Contexte débordé
Context overflowed|Kontext übergelaufen|Contexto desbordado|Contexte débordé
Overflowed!|Übergelaufen!|¡Se desbordó!|Ça déborde !
Did not fit!|Passt nicht rein!|¡No cabe!|Ça ne rentre pas !
Archive full|Archiv voll|Archivo lleno|Archives pleines
A rule blocked it|Eine Regel sperrt das|Una regla lo impide|Une règle l’interdit
Shelf empty|Regal leer|Estante vacío|Étagère vide
Could not set the alarm|Wecker ging nicht|No sonó la alarma|Réveil non réglé
Cables in a knot|Kabelsalat|Cables liados|Câbles emmêlés
Cable knot|Kabelsalat|Cables liados|Câbles emmêlés
The cable tangled|Kabelsalat|Cables liados|Câbles emmêlés
Tangled cable|Kabelsalat|Cables liados|Câbles emmêlés
Branches in a knot|Zweige verheddert|Ramas liadas|Branches emmêlées
Branch knot|Zweige verheddert|Ramas liadas|Branches emmêlées
Branches tangled|Zweige verheddert|Ramas liadas|Branches emmêlées
The branches tangled|Zweige verheddert|Ramas liadas|Branches emmêlées
The form came back|Formular kam zurück|Volvió el formulario|Formulaire renvoyé
Form came back|Formular kam zurück|Volvió el formulario|Formulaire renvoyé
A test broke|Test kaputt|Falló una prueba|Un test a cassé
Test broke|Test kaputt|Falló una prueba|Un test a cassé
Experiment broke|Versuch misslungen|Falló el experimento|Expérience ratée
The build broke|Build kaputt|Falló la compilación|Le build a cassé
Build broke|Build kaputt|Falló la compilación|Le build a cassé
Thinking|Denkt nach|Pensando|Réfléchit
Thinking deeply|Denkt tief nach|Pensando a fondo|Réfléchit à fond
Thought|Gedanke|Idea|Pensée
Writing an answer|Schreibt Antwort|Escribe la respuesta|Rédige la réponse
Writing the answer|Schreibt Antwort|Escribe la respuesta|Rédige la réponse
Writing you the answer…|Schreibt dir die Antwort…|Te escribe la respuesta…|Te rédige la réponse…
Writing the report…|Schreibt den Bericht…|Escribe el informe…|Rédige le rapport…
Reading|Liest|Leyendo|Lit
Reading a file|Liest eine Datei|Lee un archivo|Lit un fichier
Reading a page|Liest eine Seite|Lee una página|Lit une page
Reading code|Liest Code|Lee código|Lit du code
read|gelesen|leyó|a lu
Writing|Schreibt|Escribiendo|Écrit
Writing code|Schreibt Code|Escribe código|Écrit du code
Writing text|Schreibt Text|Escribe texto|Écrit du texte
Writing up findings|Schreibt Befunde auf|Anota hallazgos|Note ses constats
Writing findings|Schreibt Befunde auf|Anota hallazgos|Note ses constats
Writing memory|Merkt sich etwas|Guarda en memoria|Note en mémoire
Writing an email|Schreibt eine Mail|Escribe un correo|Écrit un mail
Writing the plan on the board|Schreibt den Plan an|Apunta el plan|Écrit le plan au tableau
wrote|geschrieben|escribió|a écrit
Edit|Bearbeiten|Editar|Modifier
Editing|Bearbeitet|Editando|Modifie
edited|bearbeitet|editó|a modifié
New file|Neue Datei|Archivo nuevo|Nouveau fichier
Notebook|Notebook|Cuaderno|Notebook
edited the notebook|Notebook bearbeitet|editó el cuaderno|a modifié le notebook
Running a command|Führt Befehl aus|Ejecuta un comando|Lance une commande
ran a command|Befehl ausgeführt|ejecutó un comando|a lancé une commande
Command|Befehl|Comando|Commande
Commands|Befehle|Comandos|Commandes
command|Befehl|comando|commande
Running tests|Testet|Ejecuta pruebas|Lance les tests
Building|Baut|Compilando|Compile
Compiling|Baut|Compilando|Compile
build|Build|compilación|build
install|Installation|instalación|installation
Installing packages|Installiert Pakete|Instala paquetes|Installe des paquets
Git work|Git-Arbeit|Trabajo con Git|Travail Git
Doing git work|Git-Arbeit|Trabajo con Git|Travail Git
On git|Bei Git|En Git|Sur Git
On the web|Im Web|En la web|Sur le web
Web|Web|Web|Web
Web search|Websuche|Búsqueda web|Recherche web
Searching the web|Sucht im Web|Busca en la web|Cherche sur le web
searched the web|im Web gesucht|buscó en la web|a cherché sur le web
Scanning a page|Liest eine Seite|Revisa una página|Parcourt une page
Search|Suche|Búsqueda|Recherche
Searching the files|Durchsucht Dateien|Busca en archivos|Fouille les fichiers
searched the files|Dateien durchsucht|buscó en archivos|a fouillé les fichiers
Finding files|Sucht Dateien|Busca archivos|Cherche des fichiers
Looking for files|Sucht Dateien|Busca archivos|Cherche des fichiers
Looking for a file|Sucht eine Datei|Busca un archivo|Cherche un fichier
looked for files|Dateien gesucht|buscó archivos|a cherché des fichiers
Touring the project|Sieht sich um|Recorre el proyecto|Visite le projet
Browsing the project|Sieht sich um|Recorre el proyecto|Visite le projet
Planning|Plant|Planificando|Planifie
Plan|Plan|Plan|Plan
Planning the research|Plant die Recherche|Planea la búsqueda|Prépare la recherche
Drawing up a plan|Zeichnet einen Plan|Traza un plan|Dessine un plan
Drawing a plan|Zeichnet einen Plan|Traza un plan|Dessine un plan
updated the plan|Plan aktualisiert|actualizó el plan|a mis à jour le plan
Handing out jobs|Verteilt Aufgaben|Reparte tareas|Distribue les tâches
Handing out tasks|Verteilt Aufgaben|Reparte tareas|Distribue les tâches
Delegating|Delegiert|Delegando|Délègue
gave a job|Aufgabe vergeben|dio una tarea|a confié une tâche
Gave a subagent a job|Unteragent beauftragt|Encargo a un subagente|Sous-agent chargé
gave an outside worker a job|externe Kraft beauftragt|encargo a un externe|a chargé un externe
Handing over|Übergibt|Entregando|Transmet
Handing over to the new run|Übergibt an den neuen Lauf|Pasa a la nueva ronda|Passe au nouveau tour
Calling an agent|Ruft einen Agenten|Llama a un agente|Appelle un agent
Sending a message|Schickt Nachricht|Envía un mensaje|Envoie un message
Flying a message|Schickt Nachricht|Envía un mensaje|Envoie un message
sent a message|Nachricht geschickt|envió un mensaje|a envoyé un message
Message|Nachricht|Mensaje|Message
Messages|Nachrichten|Mensajes|Messages
A message came, looking|Nachricht da, schaue nach|Llegó un mensaje, miro|Un message, je regarde
Announcing|Sagt es an|Anuncia|Annonce
Making an announcement|Sagt es an|Anuncia|Annonce
Compacting|Fasst zusammen|Compactando|Compacte
Compacting the context|Fasst Kontext zusammen|Compacta el contexto|Compacte le contexte
Compacting the context.|Fasst Kontext zusammen.|Compacta el contexto.|Compacte le contexte.
No compaction this time, carrying on|Diesmal nicht verdichtet, weiter|Sin compactar esta vez, sigo|Pas de compactage, je continue
Bug hunting|Jagt Fehler|Caza errores|Chasse aux bugs
Fixing a bug|Behebt einen Fehler|Arregla un error|Corrige un bug
Designing|Gestaltet|Diseñando|Conçoit
Deciding|Entscheidet|Decidiendo|Décide
Shaping the code|Formt den Code|Da forma al código|Façonne le code
Calculating|Rechnet|Calculando|Calcule
Comparing|Vergleicht|Comparando|Compare
Filtering data|Filtert Daten|Filtra datos|Filtre des données
Filling a sheet|Füllt eine Tabelle|Rellena una hoja|Remplit un tableau
Filling a table|Füllt eine Tabelle|Rellena una tabla|Remplit un tableau
In the database|In der Datenbank|En la base de datos|Dans la base
Charting|Zeichnet ein Diagramm|Hace un gráfico|Trace un graphique
Making a chart|Zeichnet ein Diagramm|Hace un gráfico|Trace un graphique
Painting|Malt|Pintando|Peint
Painting a picture|Malt ein Bild|Pinta un cuadro|Peint un tableau
Drawing pixels|Zeichnet Pixel|Dibuja píxeles|Dessine des pixels
Making an image|Macht ein Bild|Crea una imagen|Crée une image
Preparing an image|Macht ein Bild|Prepara una imagen|Prépare une image
Studying an image|Prüft ein Bild|Examina una imagen|Étudie une image
Examining an image|Prüft ein Bild|Examina una imagen|Étudie une image
Image|Bild|Imagen|Image
Composing|Komponiert|Componiendo|Compose
Listening to audio|Hört zu|Escucha audio|Écoute un son
Filming|Filmt|Filmando|Filme
Shooting video|Filmt|Graba un vídeo|Filme
Translating|Übersetzt|Traduciendo|Traduit
Reviewing|Prüft|Revisando|Relit
Reviewing (read-only)|Prüft (nur lesen)|Revisa (solo lectura)|Relit (lecture seule)
Auditing|Prüft|Auditando|Audite
Security scan|Sicherheitsprüfung|Análisis de seguridad|Contrôle sécurité
Scanning security|Sicherheitsprüfung|Análisis de seguridad|Contrôle sécurité
Detective work|Detektivarbeit|Labor de detective|Travail de détective
On a detective hunt|Auf Spurensuche|Tras la pista|Sur la piste
Got an idea|Hat eine Idee|Tuvo una idea|A une idée
Had an idea|Hat eine Idee|Tuvo una idea|A une idée
Deploying|Liefert aus|Desplegando|Déploie
Releasing|Veröffentlicht|Publicando|Publie
Archiving|Archiviert|Archivando|Archive
Cleaning up|Räumt auf|Limpiando|Nettoie
Napping|Macht ein Nickerchen|Echa una siesta|Fait la sieste
Dozing|Döst|Dormitando|Somnole
Celebrating|Feiert|Celebrando|Fait la fête
Approved|Genehmigt|Aprobado|Validé
Sweating|Schwitzt|Sudando|Transpire
Watching|Beobachtet|Vigilando|Surveille
Watching the team|Schaut dem Team zu|Vigila al equipo|Surveille l’équipe
Watching the process|Beobachtet den Prozess|Vigila el proceso|Surveille le processus
watching the process|beobachtet den Prozess|vigila el proceso|surveille le processus
Keeping watch|Hält Wache|De guardia|Monte la garde
On watch|Hält Wache|De guardia|Monte la garde
On guard duty|Hält Wache|De guardia|Monte la garde
monitor|Monitor|monitor|moniteur
Stopping|Stoppt|Deteniendo|Arrête
stopping|stoppt|deteniendo|arrête
Stopping the task|Stoppt die Aufgabe|Detiene la tarea|Arrête la tâche
stopped the task|Aufgabe gestoppt|detuvo la tarea|a arrêté la tâche
Output|Ausgabe|Salida|Sortie
Checking the task’s output|Prüft das Ergebnis|Mira la salida|Vérifie la sortie
checked a task’s output|Ergebnis geprüft|miró la salida|a vérifié la sortie
Looking at the result…|Sieht sich das Ergebnis an…|Mira el resultado…|Regarde le résultat…
Workflow|Ablauf|Flujo|Flux
Flow|Ablauf|Flujo|Flux
Starting the workflow|Startet den Ablauf|Inicia el flujo|Lance le flux
started a workflow|Ablauf gestartet|inició un flujo|a lancé un flux
Handing in my report|Gibt den Bericht ab|Entrega el informe|Rend son rapport
handed in its report|Bericht abgegeben|entregó el informe|a rendu son rapport
Report|Bericht|Informe|Rapport
Answer|Antwort|Respuesta|Réponse
Question|Frage|Pregunta|Question
I have a question for you!|Ich habe eine Frage an dich!|¡Tengo una pregunta!|J’ai une question !
asked you a question|hat dich gefragt|te preguntó algo|t’a posé une question
Skill|Skill|Habilidad|Compétence
Skills|Skills|Habilidades|Compétences
loaded a skill|Skill geladen|cargó una habilidad|a chargé une compétence
Toolbox|Werkzeugkasten|Caja de herramientas|Boîte à outils
Going through the toolbox|Kramt im Werkzeugkasten|Busca en la caja|Fouille la boîte à outils
looked in the toolbox|im Werkzeugkasten gesucht|miró en la caja|a fouillé la boîte à outils
Tool|Werkzeug|Herramienta|Outil
Using a tool|Nutzt ein Werkzeug|Usa una herramienta|Utilise un outil
Artifact|Artefakt|Artefacto|Artefact
Publishing the artifact|Veröffentlicht das Artefakt|Publica el artefacto|Publie l’artefact
published an artifact|Artefakt veröffentlicht|publicó un artefacto|a publié un artefact
Browser|Browser|Navegador|Navigateur
Using the browser|Nutzt den Browser|Usa el navegador|Utilise le navigateur
used the browser|Browser genutzt|usó el navegador|a utilisé le navigateur
Connector|Konnektor|Conector|Connecteur
Wikipedia|Wikipedia|Wikipedia|Wikipédia
Docs|Doku|Docs|Docs
Paper|Studie|Artículo|Article
File|Datei|Archivo|Fichier
Page|Seite|Página|Page
Door|Tür|Puerta|Porte
another session|andere Sitzung|otra sesión|autre session
Outside worker|Externe Kraft|Externo|Externe
Outside job|Externer Auftrag|Encargo externo|Tâche externe
Outside task|Externer Auftrag|Encargo externo|Tâche externe
Outside Expert|Externer Experte|Experto externo|Expert externe
Other|Andere|Otros|Autre
Subagent|Unteragent|Subagente|Sous-agent
Subtask|Teilaufgabe|Subtarea|Sous-tâche
New job|Neuer Auftrag|Tarea nueva|Nouvelle tâche
New job in!|Neuer Auftrag!|¡Tarea nueva!|Nouvelle tâche !
New job came in!|Neuer Auftrag!|¡Tarea nueva!|Nouvelle tâche !
Job|Auftrag|Tarea|Tâche
Task|Aufgabe|Tarea|Tâche
Job closed|Auftrag geschlossen|Tarea cerrada|Tâche close
A job started earlier|Früherer Auftrag|Tarea anterior|Tâche précédente
Back on the job|Wieder an der Arbeit|De vuelta al trabajo|De retour au travail
Back to work|Wieder an der Arbeit|De vuelta al trabajo|De retour au travail
Back to work!|Wieder an die Arbeit!|¡A trabajar otra vez!|Au travail !
Working on it|Ist dran|En ello|Je m’en occupe
look at this|sieh dir das an|mira esto|regarde ça
I cannot do that|Das kann ich nicht|No puedo hacerlo|Je ne peux pas
Waiting|Wartet|Esperando|Attend
Stalled|Hängt|Parado|En panne
No reply…|Keine Antwort…|Sin respuesta…|Pas de réponse…
No reply coming…|Keine Antwort…|Sin respuesta…|Pas de réponse…
No word from the subagent…|Unteragent meldet sich nicht…|El subagente no contesta…|Le sous-agent ne répond pas…
Waiting for a message…|Wartet auf Nachricht…|Espera un mensaje…|Attend un message…
Waiting for my helper…|Wartet auf die Hilfe…|Espera a su ayudante…|Attend son assistant…
Waiting for the background job…|Wartet auf Hintergrundarbeit…|Espera la tarea de fondo…|Attend la tâche de fond…
What I waited for is done, carrying on|Das Erwartete ist da, weiter|Ya está lo que esperaba, sigo|C’est arrivé, je continue
I went quiet, leaving|War lange still, ich gehe|Me quedé callado, me voy|Silence trop long, je pars
Time is up, leaving|Zeit um, ich gehe|Se acabó el tiempo, me voy|Temps écoulé, je pars
The team is at work, I am keeping track.|Das Team arbeitet, ich passe auf.|El equipo trabaja, yo vigilo.|L’équipe travaille, je veille.
The team is working, I am watching.|Das Team arbeitet, ich passe auf.|El equipo trabaja, yo vigilo.|L’équipe travaille, je veille.
Desk tidied, carrying on!|Aufgeräumt, weiter geht’s!|Mesa ordenada, ¡sigo!|Bureau rangé, je continue !
Hi boss!|Hallo, Chef!|¡Hola, jefe!|Salut, chef !
Hello, boss!|Hallo, Chef!|¡Hola, jefe!|Salut, chef !
Hi boss! Starting right away.|Hallo, Chef! Ich lege los.|¡Hola, jefe! Empiezo ya.|Salut, chef ! Je commence.
Hello, boss! Starting right away.|Hallo, Chef! Ich lege los.|¡Hola, jefe! Empiezo ya.|Salut, chef ! Je commence.
Got my coffee, getting to work.|Kaffee ist da, ich lege los.|Café en mano, empiezo.|Café en main, je commence.
I have got this, no worries.|Mach ich, keine Sorge.|Déjamelo a mí.|Je m’en charge.
I have the task, no worries.|Mach ich, keine Sorge.|Déjamelo a mí.|Je m’en charge.
Desk is ready, starting!|Tisch steht, los!|Mesa lista, ¡empiezo!|Bureau prêt, c’est parti !
Desk ready, starting!|Tisch steht, los!|Mesa lista, ¡empiezo!|Bureau prêt, c’est parti !
First day, so excited!|Erster Tag, so aufregend!|¡Primer día, qué nervios!|Premier jour, quel trac !
My first day, so excited!|Erster Tag, so aufregend!|¡Primer día, qué nervios!|Premier jour, quel trac !
The report is on your desk!|Bericht liegt auf dem Tisch!|¡El informe está en tu mesa!|Le rapport est sur ton bureau !
All done, delivered!|Alles fertig, abgeliefert!|¡Todo listo y entregado!|Fini et livré !
All set, delivered!|Alles fertig, abgeliefert!|¡Todo listo y entregado!|Fini et livré !
Job done, boss.|Erledigt, Chef.|Hecho, jefe.|C’est fait, chef.
All ready!|Alles bereit!|¡Todo listo!|Tout est prêt !
Job done ✓|Erledigt ✓|Hecho ✓|Fait ✓
Task done ✓|Erledigt ✓|Hecho ✓|Fait ✓
Something came up…|Da ist was…|Surgió algo…|Il y a un souci…
I am stuck, boss.|Ich hänge fest, Chef.|Me atasqué, jefe.|Je bloque, chef.
That did not work…|Hat nicht geklappt…|No funcionó…|Ça n’a pas marché…
Coffee break.|Kaffeepause.|Pausa para el café.|Pause café.
Coffee break|Kaffeepause|Pausa para el café|Pause café
Waiting for the next job.|Wartet auf Arbeit.|Espera otra tarea.|Attend la suite.
The office is quiet.|Im Büro ist es ruhig.|La oficina está tranquila.|Le bureau est calme.
The office is calm.|Im Büro ist es ruhig.|La oficina está tranquila.|Le bureau est calme.
Ready, what shall we do?|Bereit, was machen wir?|Listo, ¿qué hacemos?|Prêt, on fait quoi ?
Tidying the desk…|Räumt den Tisch auf…|Ordena la mesa…|Range son bureau…
Filing the papers.|Sortiert Papiere.|Archiva papeles.|Classe les papiers.
Looking right away.|Sehe ich mir gleich an.|Lo miro enseguida.|Je regarde tout de suite.
Got it, starting.|Alles klar, los.|Entendido, empiezo.|Compris, je commence.
reading the model|Modell wird gelesen|leyendo el modelo|modèle en cours
reading model|Modell wird gelesen|leyendo modelo|modèle en cours
low|niedrig|bajo|faible
medium|mittel|medio|moyen
high|hoch|alto|élevé
very high|sehr hoch|muy alto|très élevé
highest|maximal|máximo|maximal
maximum|maximal|máximo|maximal
off|aus|no|non
LEFT|ÜBRIG|QUEDA|RESTE
night|Nacht|noche|nuit
evening|Abend|tarde|soir
dawn|Morgen|alba|aube
day|Tag|día|jour
Boss|Chef|Jefe|Chef
Agent|Agent|Agente|Agent
Scout|Späher|Explorador|Éclaireur
Planner|Planer|Planificador|Planificateur
Quick|Flott|Rápido|Rapide
Balanced|Ausgewogen|Equilibrado|Équilibré
Deep|Gründlich|Profundo|Approfondi
Guide|Lotse|Guía|Guide
Researcher|Forscher|Investigador|Chercheur
Builder|Baumeister|Constructor|Bâtisseur
Evaluator|Gutachter|Evaluador|Évaluateur
Developer|Entwickler|Programador|Développeur
Cleaner|Aufräumer|Limpiador|Nettoyeur
Designer|Gestalter|Diseñador|Designer
Video Editor|Cutter|Editor de vídeo|Monteur
Voice Artist|Sprecher|Locutor|Voix off
Archivist|Archivar|Archivero|Archiviste
Test Engineer|Testingenieur|Probador|Testeur
Translator|Übersetzer|Traductor|Traducteur
Detective|Detektiv|Detective|Détective
Auditor|Prüfer|Auditor|Auditeur
Checker|Kontrolleur|Verificador|Vérificateur
Architect|Architekt|Arquitecto|Architecte
Accountant|Buchhalter|Contable|Comptable
Wanderer|Wanderer|Viajero|Voyageur
Messenger|Bote|Mensajero|Messager
Assistant|Assistent|Asistente|Assistant
Clone|Klon|Clon|Clone
System prompt|Systemprompt|Prompt del sistema|Prompt système
System tools|Systemwerkzeuge|Herramientas del sistema|Outils système
MCP tools|MCP-Werkzeuge|Herramientas MCP|Outils MCP
Custom agents|Eigene Agenten|Agentes propios|Agents perso
Memory files|Speicherdateien|Archivos de memoria|Fichiers mémoire
Free space|Freier Platz|Espacio libre|Espace libre
Compaction buffer|Verdichtungspuffer|Margen de compactación|Marge de compactage
Sun|So|dom|dim.
Mon|Mo|lun|lun.
Tue|Di|mar|mar.
Wed|Mi|mié|mer.
Thu|Do|jue|jeu.
Fri|Fr|vie|ven.
Sat|Sa|sáb|sam.
`

const UC = new Map(
  TABLO.trim()
    .split('\n')
    .map(l => {
      const [en = '', ...u] = l.split('|')

      return [en, u] as const
    }),
)
const YER = { de: 0, es: 1, fr: 2 } as const

/** İngilizce sözün Almancası, İspanyolcası ya da Fransızcası; tabloda yoksa undefined. */
export const ucDil = (en: string, dil: keyof typeof YER): string | undefined => UC.get(en)?.[YER[dil]]
export const UC_ANAHTAR: ReadonlySet<string> = new Set(UC.keys())
