/*
 * Desafio de leitura 2027, da planilha dela ("Desafio de leitura 2027 - Livros 2027.csv").
 * Entra uma vez só na estante (app.js → importarMetas), sem apagar nem duplicar nada:
 * livros com o mesmo título e autor que já estão no arquivo são pulados.
 * meta: "2027-01" … "2027-12" para o livro do mês, "2027-extra" para os extras.
 */
window.METAS = [
  {
    chave: 'livros-2027',
    colecao: 'livros',
    itens: [
      { meta: '2027-01', titulo: 'As Meninas', autor: 'Lygia Fagundes Telles', pais: 'BR', tamanho: 'médio', origem: 'sua escolha', idioma: 'português' },
      { meta: '2027-02', titulo: 'No seu pescoço (The Thing Around Your Neck)', autor: 'Chimamanda Ngozi Adichie', pais: 'NG', tamanho: 'curto (contos)', origem: 'Unicamp 2027', idioma: 'inglês' },
      { meta: '2027-03', titulo: 'Balada de amor ao vento', autor: 'Paulina Chiziane', pais: 'MZ', tamanho: 'curto', origem: 'Fuvest 2027', idioma: 'português' },
      { meta: '2027-04', titulo: 'Kokoro', autor: 'Natsume Soseki', pais: 'JP', tamanho: 'curto', origem: 'clássico mundial', idioma: 'português' },
      { meta: '2027-05', titulo: 'Memórias Póstumas de Brás Cubas', autor: 'Machado de Assis', pais: 'BR', tamanho: 'médio', origem: 'Unicamp 2027', idioma: 'português' },
      { meta: '2027-06', titulo: 'Os funerais da Mamãe Grande', autor: 'Gabriel García Márquez', pais: 'CO', tamanho: 'curto (contos)', origem: 'Unicamp 2027', idioma: 'português' },
      { meta: '2027-07', titulo: 'Memorial do Convento', autor: 'José Saramago', pais: 'PT', tamanho: 'longo (férias)', origem: 'Fuvest 2030', idioma: 'português' },
      { meta: '2027-08', titulo: 'Viver', autor: 'Yu Hua', pais: 'CN', tamanho: 'curto', origem: 'clássico mundial', idioma: 'português' },
      { meta: '2027-09', titulo: 'Quarto de Despejo', autor: 'Carolina Maria de Jesus', pais: 'BR', tamanho: 'curto', origem: 'Fuvest 2030', idioma: 'português' },
      { meta: '2027-10', titulo: 'A visão das plantas', autor: 'Djaimilia Pereira de Almeida', pais: 'AO', tamanho: 'curto', origem: 'Fuvest 2027', idioma: 'português' },
      { meta: '2027-11', titulo: 'A Metamorfose', autor: 'Franz Kafka', pais: 'CZ', tamanho: 'muito curto', origem: 'clássico mundial', idioma: 'português' },
      { meta: '2027-12', titulo: 'O Deus das Pequenas Coisas (The God of Small Things)', autor: 'Arundhati Roy', pais: 'IN', tamanho: 'médio (férias)', origem: 'clássico mundial', idioma: 'inglês' },
      { meta: '2027-extra', titulo: 'Todas as Cores do Céu', autor: 'Amita Trasi', pais: 'IN', origem: 'TikTok @luucomlivros', idioma: 'português', sobre: 'contemporâneo; amizade e sistema de castas' },
      { meta: '2027-extra', titulo: 'Os Imortais', autor: 'Paulliny Tort', pais: 'BR', origem: 'TikTok @luucomlivros', idioma: 'português', sobre: 'contemporâneo; neandertais e origem dos laços humanos' },
      { meta: '2027-extra', titulo: 'Stardust', autor: 'Léonora Miano', pais: 'CM', origem: 'TikTok @luucomlivros', idioma: 'português', sobre: 'contemporâneo; migração e exílio em Paris' },
      { meta: '2027-extra', titulo: 'Uma Noite, Markovitch', autor: 'Ayelet Gundar-Goshen', pais: 'IL', origem: 'TikTok @luucomlivros', idioma: 'português', sobre: 'contemporâneo; casamento de fachada' },
      { meta: '2027-extra', titulo: 'Mandíbula', autor: 'Mónica Ojeda', pais: 'EC', origem: 'TikTok @luucomlivros', idioma: 'português', sobre: 'contemporâneo; sombrio, quase terror' },
      { meta: '2027-extra', titulo: 'A Cidade do Sol (A Thousand Splendid Suns)', autor: 'Khaled Hosseini', pais: 'AF', origem: 'sua sugestão', idioma: 'inglês', sobre: 'saga de duas mulheres em Cabul; leitura pesada' },
      { meta: '2027-extra', titulo: 'A Amiga Genial', autor: 'Elena Ferrante', pais: 'IT', origem: 'sua sugestão', idioma: 'português', sobre: 'ler antes da 1ª temporada da série' },
    ],
  },
];
