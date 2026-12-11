import { DashboardTab } from './types';
import { GuideItem } from './components/PageGuideBanner';

export interface PageGuideContent {
  title: string;
  summary: string;
  items: GuideItem[];
  tip?: string;
}

export const PAGE_GUIDES: Record<DashboardTab, PageGuideContent> = {
  overview: {
    title: 'Como funciona a Visão Geral?',
    summary:
      'Esta é a tela inicial do painel. Ela mostra um resumo rápido de tudo o que precisa da sua atenção hoje no site do escritório.',
    items: [
      {
        label: 'Alertas no topo',
        description:
          'Avisam automaticamente se houver pedidos de dados (LGPD) perto do prazo de 15 dias ou novas denúncias aguardando análise.',
      },
      {
        label: 'Índice de Prontidão LGPD',
        description:
          'Mostra em porcentagem o quanto o site está completo nas obrigações de privacidade. Clique em qualquer selo colorido para ir direto à configuração.',
      },
      {
        label: 'Cartões de números',
        description:
          'Exibem totais de pedidos LGPD, denúncias, mensagens de contato, questionários, artigos e aceites de cookies. Clique em qualquer cartão para abrir a lista completa.',
      },
      {
        label: 'Ações Rápidas',
        description:
          'Atalhos diretos para publicar um novo artigo, responder pedidos LGPD, abrir o Canal de Denúncias ou editar os textos da página inicial.',
      },
    ],
    tip: 'Dica: Use o botão "Busca rápida..." no topo (ou aperte Ctrl+K) para encontrar qualquer protocolo, artigo ou tela em segundos.',
  },

  posts: {
    title: 'Como funciona Artigos & Publicações?',
    summary:
      'Aqui você cria, edita e organiza os artigos jurídicos, cartilhas e materiais em PDF que aparecem na página "Artigos e Publicações" do site.',
    items: [
      {
        label: 'Nova Publicação',
        description:
          'Cria um novo artigo ou cartilha. Você pode escrever o texto, enviar uma imagem de capa e anexar um arquivo PDF para download.',
      },
      {
        label: 'Status (Publicado / Rascunho)',
        description:
          'Clique direto no selo de status na tabela para deixar o artigo visível no site (Publicado) ou escondido enquanto você termina de revisar (Rascunho).',
      },
      {
        label: 'Endereço da Página (URL)',
        description:
          'É o final do link do artigo no site (ex.: /cartilha-lgpd/). O botão "Gerar" cria o link automaticamente a partir do título.',
      },
      {
        label: 'Campos de SEO',
        description:
          'Definem o título e o resumo que aparecem quando alguém pesquisa o assunto no Google. A caixa "Prévia no Google" mostra exatamente como vai ficar.',
      },
    ],
    tip: 'Segurança: Todos os arquivos de imagem e PDF enviados passam automaticamente por verificação de integridade antes de serem publicados.',
  },

  pages: {
    title: 'Como funciona Páginas & Áreas de Atuação?',
    summary:
      'Gerencie o conteúdo das páginas fixas do site (como Quem Somos e Contato) e os serviços oferecidos em Áreas de Atuação.',
    items: [
      {
        label: 'Aba Páginas Institucionais',
        description:
          'Lista as páginas principais do site. Clique no lápis para editar o texto ou título do Google (SEO), ou no selo "Ativa/Rascunho" para exibir ou ocultar.',
      },
      {
        label: 'Aba Áreas de Atuação',
        description:
          'Controla os ramos do Direito atendidos pelo escritório (ex.: Direito Civil, Trabalho, LGPD). Você pode criar novas áreas, editar descrições e definir a ordem de exibição.',
      },
      {
        label: 'Ícone de abrir em nova aba',
        description:
          'Permite visualizar imediatamente como a página ou área está aparecendo para os visitantes no site oficial.',
      },
    ],
    tip: 'Atenção: Qualquer alteração salva aqui é atualizada imediatamente no site público.',
  },

  lgpd: {
    title: 'Como funciona Requisições LGPD?',
    summary:
      'Quando um cliente ou visitante pede acesso, correção ou exclusão dos seus dados pessoais pelo site, o pedido chega aqui com um código de protocolo.',
    items: [
      {
        label: 'Prazo Legal (15 dias)',
        description:
          'A lei determina resposta em até 15 dias. A coluna de prazo mostra automaticamente quantos dias faltam e destaca em amarelo ou vermelho os casos urgentes.',
      },
      {
        label: 'Botão "Tratar"',
        description:
          'Abre todos os detalhes do pedido, os documentos anexados pelo solicitante e a busca automática de onde os dados dessa pessoa aparecem no sistema.',
      },
      {
        label: 'Botões de apoio (Portabilidade, Minuta e Anonimização)',
        description:
          'Dentro do pedido, você pode baixar um arquivo JSON com todos os dados da pessoa, preencher uma resposta jurídica pronta em 1 clique ou anonimizar os dados dela com segurança.',
      },
      {
        label: 'Resposta Oficial ao Titular',
        description:
          'O texto salvo neste campo fica disponível para o solicitante consultar no site usando o número de protocolo e o e-mail/telefone cadastrado.',
      },
    ],
    tip: 'Importante: Sempre confira os documentos anexados e marque "Identidade Validada" antes de entregar dados pessoais a quem fez o pedido.',
  },

  cookies: {
    title: 'Como funciona Cookies & Aceites?',
    summary:
      'Controle o aviso de cookies que aparece quando alguém entra no site, a lista transparente de cookies usados e o histórico de quem aceitou ou recusou.',
    items: [
      {
        label: 'Banner & Categorias',
        description:
          'Permite ligar/desligar o aviso de cookies e editar os textos dos botões. A caixa escura no topo mostra uma prévia ao vivo de como o visitante verá o aviso.',
      },
      {
        label: 'Inventário de Cookies',
        description:
          'Tabela que explica ao visitante cada cookie ou dado salvo no navegador, para que serve e por quanto tempo fica guardado.',
      },
      {
        label: 'Prova de Consentimentos',
        description:
          'Registra cada escolha feita pelos visitantes (aceitar tudo ou apenas essenciais). Você pode filtrar, exportar em planilha (CSV) ou revogar um aceite quando solicitado.',
      },
    ],
    tip: 'Dica: Se você mudar o número da "Versão do Termo" (ex.: de 2.3 para 2.4), o site pedirá o aceite dos visitantes novamente.',
  },

  governance: {
    title: 'Como funciona Governança & ROPA?',
    summary:
      'Central de organização interna de privacidade (LGPD). Cada aba abaixo corresponde a um documento ou controle exigido pela lei — escolha a aba que deseja consultar ou atualizar.',
    items: [
      {
        label: 'ROPA (Inventário de Dados)',
        description:
          'Lista de forma organizada quais rotinas do escritório usam dados pessoais (ex.: atendimento, denúncias), por qual motivo e por quanto tempo ficam guardados.',
      },
      {
        label: 'RIPD & LIA (Avaliações de Risco)',
        description:
          'Documentos que registram análises de risco (RIPD) e justificativas de uso por legítimo interesse (LIA) para apresentar à ANPD se solicitado.',
      },
      {
        label: 'Operadores & Retenção',
        description:
          'Em "Operadores", cadastre empresas parceiras de tecnologia (como hospedagem e banco). Em "Retenção & Descarte", configure prazos e apague/anonimize dados vencidos.',
      },
      {
        label: 'Incidentes, DPO & Acessos',
        description:
          'Registre eventuais incidentes de segurança (prazo de 3 dias úteis para a ANPD), atualize os contatos do DPO exibidos no site e gerencie quem tem acesso ao painel.',
      },
    ],
    tip: 'Privacidade garantida: Os incidentes de segurança registrados aqui ficam salvos em área privada e nunca são exibidos publicamente no site.',
  },

  legal_docs: {
    title: 'Como funciona Privacidade & Termos?',
    summary:
      'Edite e publique o Aviso de Privacidade e os Termos de Uso exibidos na Central de Proteção de Dados do site, mantendo o histórico de todas as versões anteriores.',
    items: [
      {
        label: 'Política de Privacidade e Termos de Uso',
        description:
          'Escolha qual documento deseja editar. Você pode usar o modo "Lado a Lado" para escrever à esquerda e ver exatamente como ficará no site à direita.',
      },
      {
        label: 'Versão e Resumo das Alterações',
        description:
          'Sempre que atualizar um texto, aumente o número da versão (ex.: 2.3 → 2.4) e escreva em 1 frase o que mudou. Isso fica registrado no histórico exigido pela LGPD.',
      },
      {
        label: 'Histórico de Versões',
        description:
          'Permite consultar qualquer versão antiga já publicada (ícone de olho) ou restaurá-la no editor caso precise voltar atrás.',
      },
    ],
    tip: 'Dica: Use os botões "Título", "Parágrafo", "Negrito" e "Lista" acima da caixa de texto para formatar facilmente sem precisar saber código.',
  },

  denuncias: {
    title: 'Como funciona o Canal de Denúncias?',
    summary:
      'Receba e acompanhe relatos enviados pelo Canal de Denúncias do site, sejam eles totalmente anônimos ou identificados, mantendo total sigilo.',
    items: [
      {
        label: 'Filtros e Busca',
        description:
          'Filtre rapidamente por status (Novo Relato, Em Apuração, Concluído, Arquivado) ou separe relatos anônimos dos identificados.',
      },
      {
        label: 'Botão "Apurar"',
        description:
          'Abre o relato completo, pessoas envolvidas, data/local informados e eventuais arquivos de evidência anexados (abertos com link temporário seguro).',
      },
      {
        label: 'Notas Internas vs. Retorno ao Relatante',
        description:
          '"Notas Internas" são visíveis apenas para a equipe interna. Já o "Retorno ao Relatante" é o parecer que o denunciante lê no site usando o código de protocolo dele.',
      },
    ],
    tip: 'Sigilo: Nunca inclua nomes de testemunhas ou detalhes confidenciais no campo de retorno público ao relatante.',
  },

  quizzes: {
    title: 'Como funciona Conformidade Quiz?',
    summary:
      'Mostra todas as empresas fornecedoras e parceiras que responderam ao Questionário de Conformidade LGPD no site, com nota automática e documentos enviados.',
    items: [
      {
        label: 'Índice LGPD (Nota %)',
        description:
          'Classifica automaticamente cada fornecedor em Adequado (80% ou mais), Em Adequação (50% a 79%) ou Crítico (abaixo de 50%).',
      },
      {
        label: 'Botão "Detalhes"',
        description:
          'Exibe todas as respostas enviadas pela empresa, dados de CNPJ/endereço e links seguros para baixar cada documento comprobatório anexado.',
      },
      {
        label: 'Imprimir / Salvar PDF e Exportar CSV',
        description:
          'Você pode gerar um relatório em PDF dentro da janela de detalhes ou baixar toda a lista em planilha (CSV) para controle de fornecedores.',
      },
    ],
    tip: 'Atenção: Caso um fornecedor peça revisão humana da pontuação (Art. 20 LGPD), use os detalhes desta tela para auditar cada resposta.',
  },

  messages: {
    title: 'Como funciona Mensagens de Contato?',
    summary:
      'Caixa de entrada com todos os contatos, dúvidas e pedidos de atendimento enviados pelos visitantes através do formulário "Fale Conosco" do site.',
    items: [
      {
        label: 'Status da Mensagem',
        description:
          'Chega como "Pendente", muda automaticamente para "Lido" quando você abre, e você pode clicar em "Marcar como Respondida" após atender o cliente.',
      },
      {
        label: 'Responder rapidamente',
        description:
          'Dentro da mensagem aberta, basta clicar no telefone para abrir o WhatsApp do cliente ou em "Responder por E-mail" para iniciar a resposta.',
      },
      {
        label: 'Anexos seguros',
        description:
          'Se o visitante enviou arquivos, clique sobre o anexo para visualizá-lo em uma nova aba através de um link temporário protegido.',
      },
    ],
    tip: 'Organização: Sempre marque a mensagem como "Respondida" após o retorno para que o restante da equipe saiba que o contato já foi atendido.',
  },

  content: {
    title: 'Como funciona Configurações & Textos da Home?',
    summary:
      'Central de preferências do site e da sua conta. Use o menu à esquerda para alternar entre dados do escritório, textos da página inicial, redes sociais, sua senha e suporte.',
    items: [
      {
        label: 'Geral & Contato',
        description: 'Altera nome do escritório, WhatsApp, e-mails oficiais e endereço exibidos no site.',
      },
      {
        label: 'Textos da Home & Redes Sociais',
        description: 'Permite editar as frases principais da capa do site e atualizar links de Instagram, LinkedIn, YouTube e Facebook.',
      },
      {
        label: 'Conta & Segurança',
        description: 'Atualize seu nome de exibição no painel e altere sua senha de acesso sempre que desejar.',
      },
      {
        label: 'Sistema & Suporte',
        description: 'Baixe um backup das configurações em JSON e acesse os canais diretos de suporte técnico da ApexCode.',
      },
    ],
    tip: 'Dica: Após editar qualquer campo de Geral, Home ou Redes Sociais, clique em "Salvar e Publicar Alterações" no final da página.',
  },

  settings: {
    title: 'Como funciona Configurações Gerais?',
    summary:
      'Central de preferências do site e da sua conta. Use o menu à esquerda para escolher o que deseja ajustar — cada campo possui um ícone (i) com explicação prática.',
    items: [
      {
        label: 'Geral & Contato',
        description: 'Atualize nome do escritório, telefone/WhatsApp, e-mails oficiais e endereço físico.',
      },
      {
        label: 'Textos da Home & Redes Sociais',
        description: 'Edite as frases principais exibidas na página inicial e os links das redes sociais oficiais.',
      },
      {
        label: 'Conta & Segurança',
        description: 'Consulte seu nível de acesso, edite seu nome no painel e altere sua senha de login.',
      },
      {
        label: 'Sistema & Suporte',
        description: 'Atalhos rápidos para módulos LGPD, exportação de backup em JSON e contato com o suporte técnico ApexCode.',
      },
    ],
    tip: 'Lembrete: Passe o mouse ou clique no ícone (i) ao lado de qualquer campo para ver um exemplo de preenchimento.',
  },

  audit: {
    title: 'Como funciona Auditoria & Segurança?',
    summary:
      'Acompanhe tudo o que foi feito no painel administrativo (quem alterou o quê e quando), consulte consentimentos registrados e gerencie a senha da sua conta.',
    items: [
      {
        label: 'Trilha de Auditoria',
        description:
          'Histórico imutável de logins, criações, edições, exclusões e anonimizações feitas pela equipe. Clique no ícone de olho para ver o que mudou.',
      },
      {
        label: 'Consentimentos LGPD',
        description:
          'Consulta rápida e exportação em planilha (CSV) dos aceites de cookies e formulários registrados no site.',
      },
      {
        label: 'Segurança & Suporte',
        description:
          'Mostra seus dados de acesso, permite trocar sua senha e traz os canais oficiais de suporte técnico e privacidade da ApexCode.',
      },
    ],
    tip: 'Por segurança, sua sessão é encerrada automaticamente após 60 minutos sem atividade no painel.',
  },
};
