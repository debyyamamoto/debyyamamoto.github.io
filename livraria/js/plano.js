/*
 * Plano de leitura da Bíblia 2027–2028 (do "Cronograma de leitura da Bíblia.html" dela):
 * 2 capítulos por dia, de segunda a sábado; domingo é livre, para colocar em dia.
 * Começando em 01/01/2027 (sexta), a leitura n cai exatamente na data do cronograma
 * e termina em 13/10/2028 com o Salmo 150.
 * Cada linha abaixo é uma semana de leituras (6), separadas por "|".
 */
window.PLANO = (() => {
  const SEQUENCIA = [
    'Mateus 1–2|Mateus 3–4|Mateus 5–6|Mateus 7–8|Mateus 9–10|Mateus 11–12',
    'Mateus 13–14|Mateus 15–16|Mateus 17–18|Mateus 19–20|Mateus 21–22|Mateus 23–24',
    'Mateus 25–26|Mateus 27–28|Gênesis 1–2|Gênesis 3–4|Gênesis 5–6|Gênesis 7–8',
    'Gênesis 9–10|Gênesis 11–12|Gênesis 13–14|Gênesis 15–16|Gênesis 17–18|Gênesis 19–20',
    'Gênesis 21–22|Gênesis 23–24|Gênesis 25–26|Gênesis 27–28|Gênesis 29–30|Gênesis 31–32',
    'Gênesis 33–34|Gênesis 35–36|Gênesis 37–38|Gênesis 39–40|Gênesis 41–42|Gênesis 43–44',
    'Gênesis 45–46|Gênesis 47–48|Gênesis 49–50|Marcos 1–2|Marcos 3–4|Marcos 5–6',
    'Marcos 7–8|Marcos 9–10|Marcos 11–12|Marcos 13–14|Marcos 15–16|Êxodo 1–2',
    'Êxodo 3–4|Êxodo 5–6|Êxodo 7–8|Êxodo 9–10|Êxodo 11–12|Êxodo 13–14',
    'Êxodo 15–16|Êxodo 17–18|Êxodo 19–20|Êxodo 21–22|Êxodo 23–24|Êxodo 25–26',
    'Êxodo 27–28|Êxodo 29–30|Êxodo 31–32|Êxodo 33–34|Êxodo 35–36|Êxodo 37–38',
    'Êxodo 39–40|Lucas 1–2|Lucas 3–4|Lucas 5–6|Lucas 7–8|Lucas 9–10',
    'Lucas 11–12|Lucas 13–14|Lucas 15–16|Lucas 17–18|Lucas 19–20|Lucas 21–22',
    'Lucas 23–24|Levítico 1–2|Levítico 3–4|Levítico 5–6|Levítico 7–8|Levítico 9–10',
    'Levítico 11–12|Levítico 13–14|Levítico 15–16|Levítico 17–18|Levítico 19–20|Levítico 21–22',
    'Levítico 23–24|Levítico 25–27|João 1–2|João 3–4|João 5–6|João 7–8',
    'João 9–10|João 11–12|João 13–14|João 15–16|João 17–18|João 19–21',
    'Números 1–2|Números 3–4|Números 5–6|Números 7–8|Números 9–10|Números 11–12',
    'Números 13–14|Números 15–16|Números 17–18|Números 19–20|Números 21–22|Números 23–24',
    'Números 25–26|Números 27–28|Números 29–30|Números 31–32|Números 33–34|Números 35–36',
    'Atos 1–2|Atos 3–4|Atos 5–6|Atos 7–8|Atos 9–10|Atos 11–12',
    'Atos 13–14|Atos 15–16|Atos 17–18|Atos 19–20|Atos 21–22|Atos 23–24',
    'Atos 25–26|Atos 27–28|Deuteronômio 1–2|Deuteronômio 3–4|Deuteronômio 5–6|Deuteronômio 7–8',
    'Deuteronômio 9–10|Deuteronômio 11–12|Deuteronômio 13–14|Deuteronômio 15–16|Deuteronômio 17–18|Deuteronômio 19–20',
    'Deuteronômio 21–22|Deuteronômio 23–24|Deuteronômio 25–26|Deuteronômio 27–28|Deuteronômio 29–30|Deuteronômio 31–32',
    'Deuteronômio 33–34|Josué 1–2|Josué 3–4|Josué 5–6|Josué 7–8|Josué 9–10',
    'Josué 11–12|Josué 13–14|Josué 15–16|Josué 17–18|Josué 19–20|Josué 21–22',
    'Josué 23–24|Juízes 1–2|Juízes 3–4|Juízes 5–6|Juízes 7–8|Juízes 9–10',
    'Juízes 11–12|Juízes 13–14|Juízes 15–16|Juízes 17–18|Juízes 19–21|Rute 1–2',
    'Rute 3–4|1 Samuel 1–2|1 Samuel 3–4|1 Samuel 5–6|1 Samuel 7–8|1 Samuel 9–10',
    '1 Samuel 11–12|1 Samuel 13–14|1 Samuel 15–16|1 Samuel 17–18|1 Samuel 19–20|1 Samuel 21–22',
    '1 Samuel 23–24|1 Samuel 25–26|1 Samuel 27–28|1 Samuel 29–31|2 Samuel 1–2|2 Samuel 3–4',
    '2 Samuel 5–6|2 Samuel 7–8|2 Samuel 9–10|2 Samuel 11–12|2 Samuel 13–14|2 Samuel 15–16',
    '2 Samuel 17–18|2 Samuel 19–20|2 Samuel 21–22|2 Samuel 23–24|1 Reis 1–2|1 Reis 3–4',
    '1 Reis 5–6|1 Reis 7–8|1 Reis 9–10|1 Reis 11–12|1 Reis 13–14|1 Reis 15–16',
    '1 Reis 17–18|1 Reis 19–20|1 Reis 21–22|2 Reis 1–2|2 Reis 3–4|2 Reis 5–6',
    '2 Reis 7–8|2 Reis 9–10|2 Reis 11–12|2 Reis 13–14|2 Reis 15–16|2 Reis 17–18',
    '2 Reis 19–20|2 Reis 21–22|2 Reis 23–25|1 Crônicas 1–2|1 Crônicas 3–4|1 Crônicas 5–6',
    '1 Crônicas 7–8|1 Crônicas 9–10|1 Crônicas 11–12|1 Crônicas 13–14|1 Crônicas 15–16|1 Crônicas 17–18',
    '1 Crônicas 19–20|1 Crônicas 21–22|1 Crônicas 23–24|1 Crônicas 25–26|1 Crônicas 27–29|2 Crônicas 1–2',
    '2 Crônicas 3–4|2 Crônicas 5–6|2 Crônicas 7–8|2 Crônicas 9–10|2 Crônicas 11–12|2 Crônicas 13–14',
    '2 Crônicas 15–16|2 Crônicas 17–18|2 Crônicas 19–20|2 Crônicas 21–22|2 Crônicas 23–24|2 Crônicas 25–26',
    '2 Crônicas 27–28|2 Crônicas 29–30|2 Crônicas 31–32|2 Crônicas 33–34|2 Crônicas 35–36|Esdras 1–2',
    'Esdras 3–4|Esdras 5–6|Esdras 7–8|Esdras 9–10|Neemias 1–2|Neemias 3–4',
    'Neemias 5–6|Neemias 7–8|Neemias 9–10|Neemias 11–13|Ester 1–2|Ester 3–4',
    'Ester 5–6|Ester 7–8|Ester 9–10|Romanos 1–2|Romanos 3–4|Romanos 5–6',
    'Romanos 7–8|Romanos 9–10|Romanos 11–12|Romanos 13–14|Romanos 15–16|1 Coríntios 1–2',
    '1 Coríntios 3–4|1 Coríntios 5–6|1 Coríntios 7–8|1 Coríntios 9–10|1 Coríntios 11–12|1 Coríntios 13–14',
    '1 Coríntios 15–16|2 Coríntios 1–2|2 Coríntios 3–4|2 Coríntios 5–6|2 Coríntios 7–8|2 Coríntios 9–10',
    '2 Coríntios 11–13|Gálatas 1–2|Gálatas 3–4|Gálatas 5–6|Efésios 1–2|Efésios 3–4',
    'Efésios 5–6|Filipenses 1–2|Filipenses 3–4|Colossenses 1–2|Colossenses 3–4|1 Tessalonicenses 1–2',
    '1 Tessalonicenses 3–5|2 Tessalonicenses 1–3|1 Timóteo 1–2|1 Timóteo 3–4|1 Timóteo 5–6|2 Timóteo 1–2',
    '2 Timóteo 3–4|Tito 1–3 + Filemom|Jó 1–2|Jó 3–4|Jó 5–6|Jó 7–8',
    'Jó 9–10|Jó 11–12|Jó 13–14|Jó 15–16|Jó 17–18|Jó 19–20',
    'Jó 21–22|Jó 23–24|Jó 25–26|Jó 27–28|Jó 29–30|Jó 31–32',
    'Jó 33–34|Jó 35–36|Jó 37–38|Jó 39–40|Jó 41–42|Provérbios 1–2',
    'Provérbios 3–4|Provérbios 5–6|Provérbios 7–8|Provérbios 9–10|Provérbios 11–12|Provérbios 13–14',
    'Provérbios 15–16|Provérbios 17–18|Provérbios 19–20|Provérbios 21–22|Provérbios 23–24|Provérbios 25–26',
    'Provérbios 27–28|Provérbios 29–31|Eclesiastes 1–2|Eclesiastes 3–4|Eclesiastes 5–6|Eclesiastes 7–8',
    'Eclesiastes 9–10|Eclesiastes 11–12|Cânticos 1–2|Cânticos 3–4|Cânticos 5–6|Cânticos 7–8',
    'Isaías 1–2|Isaías 3–4|Isaías 5–6|Isaías 7–8|Isaías 9–10|Isaías 11–12',
    'Isaías 13–14|Isaías 15–16|Isaías 17–18|Isaías 19–20|Isaías 21–22|Isaías 23–24',
    'Isaías 25–26|Isaías 27–28|Isaías 29–30|Isaías 31–32|Isaías 33–34|Isaías 35–36',
    'Isaías 37–38|Isaías 39–40|Isaías 41–42|Isaías 43–44|Isaías 45–46|Isaías 47–48',
    'Isaías 49–50|Salmos 1–3|Isaías 51–52|Isaías 53–54|Isaías 55–56|Isaías 57–58',
    'Isaías 59–60|Salmos 4–6|Isaías 61–62|Isaías 63–64|Isaías 65–66|Jeremias 1–2',
    'Jeremias 3–4|Salmos 7–9|Jeremias 5–6|Jeremias 7–8|Jeremias 9–10|Jeremias 11–12',
    'Jeremias 13–14|Salmos 10–12|Jeremias 15–16|Jeremias 17–18|Jeremias 19–20|Jeremias 21–22',
    'Jeremias 23–24|Salmos 13–15|Jeremias 25–26|Jeremias 27–28|Jeremias 29–30|Jeremias 31–32',
    'Jeremias 33–34|Salmos 16–18|Jeremias 35–36|Jeremias 37–38|Jeremias 39–40|Jeremias 41–42',
    'Jeremias 43–44|Salmos 19–21|Jeremias 45–46|Jeremias 47–48|Jeremias 49–50|Jeremias 51–52',
    'Lamentações 1–2|Salmos 22–24|Lamentações 3–5|Ezequiel 1–2|Ezequiel 3–4|Ezequiel 5–6',
    'Ezequiel 7–8|Salmos 25–27|Ezequiel 9–10|Ezequiel 11–12|Ezequiel 13–14|Ezequiel 15–16',
    'Ezequiel 17–18|Salmos 28–30|Ezequiel 19–20|Ezequiel 21–22|Ezequiel 23–24|Ezequiel 25–26',
    'Ezequiel 27–28|Salmos 31–33|Ezequiel 29–30|Ezequiel 31–32|Ezequiel 33–34|Ezequiel 35–36',
    'Ezequiel 37–38|Salmos 34–36|Ezequiel 39–40|Ezequiel 41–42|Ezequiel 43–44|Ezequiel 45–46',
    'Ezequiel 47–48|Salmos 37–39|Daniel 1–2|Daniel 3–4|Daniel 5–6|Daniel 7–8',
    'Daniel 9–10|Salmos 40–42|Daniel 11–12|Hebreus 1–2|Hebreus 3–4|Hebreus 5–6',
    'Hebreus 7–8|Salmos 43–45|Hebreus 9–10|Hebreus 11–13|Tiago 1–2|Tiago 3–5',
    '1 Pedro 1–2|Salmos 46–48|1 Pedro 3–5|2 Pedro 1–3|1 João 1–2|1 João 3–5',
    '2 João + 3 João + Judas|Salmos 49–51|Oseias 1–2|Oseias 3–4|Oseias 5–6|Oseias 7–8',
    'Oseias 9–10|Salmos 52–54|Oseias 11–12|Oseias 13–14|Joel 1–3|Obadias',
    'Amós 1–2|Salmos 55–57|Amós 3–4|Amós 5–6|Amós 7–9|Jonas 1–2',
    'Jonas 3–4|Salmos 58–60|Miqueias 1–2|Miqueias 3–4|Miqueias 5–7|Naum 1–3',
    'Habacuque 1–3|Salmos 61–63|Sofonias 1–3|Ageu 1–2|Zacarias 1–2|Zacarias 3–4',
    'Zacarias 5–6|Salmos 64–66|Zacarias 7–8|Zacarias 9–10|Zacarias 11–12|Zacarias 13–14',
    'Malaquias 1–2|Salmos 67–69|Malaquias 3–4|Apocalipse 1–2|Apocalipse 3–4|Apocalipse 5–6',
    'Apocalipse 7–8|Salmos 70–72|Apocalipse 9–10|Apocalipse 11–12|Apocalipse 13–14|Apocalipse 15–16',
    'Apocalipse 17–18|Salmos 73–75|Apocalipse 19–20|Apocalipse 21–22|Salmos 76–78|Salmos 79–81',
    'Salmos 82–84|Salmos 85–87|Salmos 88–90|Salmos 91–93|Salmos 94–96|Salmos 97–99',
    'Salmos 100–102|Salmos 103–105|Salmos 106–108|Salmos 109–111|Salmos 112–114|Salmos 115–117',
    'Salmo 118|Salmo 119|Salmos 120–122|Salmos 123–125|Salmos 126–128|Salmos 129–131',
    'Salmos 132–134|Salmos 135–137|Salmos 138–140|Salmos 141–143|Salmos 144–146|Salmos 147–149',
    'Salmo 150',
  ].join('|').split('|');

  const INICIO = '2027-01-01'; // começo sugerido (o primeiro dia do cronograma)
  const LIVRE = 0; // domingo

  /** Leitura n do plano (1 = Mateus 1–2); depois da última, recomeça. Devolve [texto] ou null. */
  function doDia(n) {
    if (!(n >= 1)) return null;
    return [SEQUENCIA[(n - 1) % SEQUENCIA.length]];
  }

  /** As leituras já vêm com o nome do livro por extenso ("Gênesis 1–2", "Salmo 150"). */
  function formatar(partes) {
    return { principal: partes.join(' · '), extra: '' };
  }

  return { doDia, total: SEQUENCIA.length, formatar, INICIO, LIVRE };
})();
