import { useEffect, useMemo, useState } from 'react'

const techniques = [
  {
    id: 'cluster-set',
    name: 'Cluster set',
    summary: 'Quebre uma série pesada em mini-blocos com pausas curtas para sustentar qualidade e carga.',
    what: 'O cluster set divide uma série em blocos menores, com pausas de 10 a 30 segundos entre eles. Isso permite manter velocidade, técnica e carga mais altas do que em uma série contínua.',
    benefits: 'É útil para força, potência e prática técnica sob carga alta. Também ajuda a acumular repetições de qualidade sem depender de falha muscular precoce.',
    whenToUse: 'Use em levantamentos compostos e fases voltadas a desempenho, especialmente quando o objetivo é manter intensidade elevada com fadiga mais controlada.',
    execution: 'Exemplo: em vez de 1x6, faça 3 blocos de 2 repetições com 15 segundos de pausa. Mantenha a mesma carga e encerre se a técnica ou a velocidade caírem de forma clara.',
    cautions: 'Não transforme cluster set em descanso longo disfarçado. O método perde valor se a carga estiver leve demais ou se a pausa descaracterizar a série.',
  },
  {
    id: 'drop-set',
    name: 'Drop set',
    summary: 'Continue a série após reduzir a carga para aumentar estresse metabólico e volume efetivo.',
    what: 'No drop set, você executa uma série até perto da falha técnica, reduz a carga e continua com o mínimo de transição possível.',
    benefits: 'A técnica aumenta densidade de treino e tempo sob tensão, sendo útil para hipertrofia em exercícios com troca de carga rápida.',
    whenToUse: 'Funciona melhor em máquinas e isoladores, geralmente na última série do exercício ou em blocos específicos de maior fadiga local.',
    execution: 'Faça a série principal, reduza a carga em 20% a 30% e prossiga imediatamente. Se necessário, realize uma segunda queda menor, mantendo execução estável.',
    cautions: 'Evite aplicar com frequência alta em exercícios livres pesados. O acúmulo de fadiga pode degradar a técnica e prejudicar recuperação.',
  },
  {
    id: 'bi-set',
    name: 'Bi-set',
    summary: 'Combine dois exercícios em sequência para aumentar densidade, volume e estímulo local.',
    what: 'No bi-set, dois exercícios são executados em sequência, com pouco ou nenhum descanso entre eles. Eles podem trabalhar o mesmo grupo muscular, grupos antagonistas ou movimentos complementares.',
    benefits: 'A técnica aumenta densidade de treino, economiza tempo e pode elevar o estresse metabólico. Também permite combinar exercícios principais e acessórios de forma eficiente.',
    whenToUse: 'Use em blocos de hipertrofia, acessórios ou exercícios com baixo risco técnico. Bi-sets antagonistas, como empurrar e puxar, costumam preservar melhor a qualidade da execução.',
    execution: 'Exemplo: faça supino inclinado e, logo em seguida, crucifixo na máquina. Descanse apenas depois do segundo exercício e repita pelo número de rodadas planejado.',
    cautions: 'Evite usar em dois exercícios livres pesados quando a fadiga comprometer segurança ou técnica. O método deve aumentar eficiência, não transformar todas as séries em esforço máximo.',
  },
  {
    id: 'tri-set',
    name: 'Tri-set',
    summary: 'Execute três exercícios em sequência para criar um bloco intenso e concentrado de trabalho.',
    what: 'O tri-set combina três exercícios seguidos, normalmente com descanso apenas ao final da sequência. Pode focar o mesmo grupo muscular ou organizar padrões complementares.',
    benefits: 'É útil para aumentar densidade, gerar alto volume em pouco tempo e criar estímulo metabólico forte, especialmente em exercícios acessórios ou máquinas.',
    whenToUse: 'Use em fases de hipertrofia, finalizações de treino ou blocos com objetivo claro de volume. Funciona melhor quando os exercícios têm execução estável e troca rápida.',
    execution: 'Exemplo: elevação lateral, desenvolvimento na máquina e face pull em sequência. Complete os três exercícios, descanse e então inicie a próxima rodada.',
    cautions: 'Tri-set acumula fadiga rapidamente. Se a técnica piora no segundo ou terceiro exercício, reduza carga, simplifique o bloco ou use menos rodadas.',
  },
  {
    id: 'rest-pause',
    name: 'Rest-pause',
    summary: 'Aproxime-se da falha, descanse poucos segundos e retome para extrair repetições adicionais de qualidade.',
    what: 'Rest-pause combina uma série principal com pausas muito curtas, normalmente de 10 a 20 segundos, seguidas por pequenos blocos extras.',
    benefits: 'Permite acumular mais repetições próximas da falha sem alongar demais a sessão. É eficiente para hipertrofia e densidade de treino.',
    whenToUse: 'Use em exercícios com boa estabilidade e baixo risco técnico relativo, quando quiser intensificar o estímulo sem adicionar muitas séries completas.',
    execution: 'Faça a série até restarem poucas repetições em reserva, pause brevemente e complete mais 2 a 4 repetições. Repita uma ou duas vezes conforme o objetivo.',
    cautions: 'Não use se a técnica já estiver instável na série principal. O método é exigente e pode elevar bastante a fadiga periférica.',
  },
  {
    id: 'negative-reps',
    name: 'Séries negativas',
    summary: 'Dê ênfase à fase excêntrica do movimento para aumentar controle, tensão e estímulo muscular.',
    what: 'Séries negativas priorizam a fase excêntrica, quando o músculo resiste à carga enquanto alonga. A descida é feita de forma mais lenta e controlada do que em uma repetição convencional.',
    benefits: 'Podem melhorar controle motor, consciência técnica e estímulo hipertrófico. Também ajudam a trabalhar pontos em que o aluno precisa de mais domínio do movimento.',
    whenToUse: 'Use em exercícios estáveis, com carga controlável e quando o objetivo for técnica, hipertrofia ou reforço da fase excêntrica. É mais seguro em máquinas, cabos e movimentos assistidos.',
    execution: 'Exemplo: no puxador, puxe a barra de forma normal e retorne em 3 a 5 segundos, mantendo controle durante todo o percurso. Use poucas séries e monitore fadiga.',
    cautions: 'A fase excêntrica tende a gerar bastante dano muscular e dor tardia. Evite excesso de volume, cargas que exijam compensação ou uso sem controle técnico.',
  },
  {
    id: 'rpe',
    name: 'RPE',
    summary: 'Escala de esforço percebido para ajustar carga e volume com base na dificuldade real da série.',
    what: 'RPE significa Rating of Perceived Exertion. Na musculação, costuma ser interpretado em conjunto com repetições em reserva para estimar o quão perto a série ficou da falha.',
    benefits: 'Ajuda a autoregular o treino, adaptar dias bons ou ruins e manter coerência de esforço mesmo quando sono, estresse ou recuperação variam.',
    whenToUse: 'É especialmente útil em exercícios compostos, fases de progressão de carga e programas em que a resposta diária do atleta precisa influenciar o treino.',
    execution: 'Exemplo: RPE 8 indica cerca de 2 repetições em reserva. Se a meta era RPE 8 e a série pareceu um RPE 9, ajuste a carga ou o volume nas próximas séries.',
    cautions: 'RPE depende de prática e honestidade na leitura do esforço. Iniciantes podem errar para cima ou para baixo, então convém usar o método com referências objetivas.',
  },
] as const
type Technique = (typeof techniques)[number]

export function TechniquesPage() {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Technique>(techniques[0])
  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return techniques
    return techniques.filter(
      (technique) =>
        technique.name.toLowerCase().includes(normalized) ||
        technique.summary.toLowerCase().includes(normalized),
    )
  }, [query])

  const selectedTechnique =
    filtered.find((technique) => technique.id === selected.id) || filtered[0] || selected

  useEffect(() => {
    if (selectedTechnique.id !== selected.id) {
      setSelected(selectedTechnique)
    }
  }, [selected, selectedTechnique])

  return (
    <div>
      <header className="page-header">
        <div>
          <span className="eyebrow">Referência prática</span>
          <h1>Técnicas de treino</h1>
          <p>Consulte métodos de intensidade e autoregulação para decidir quando e como usar cada um.</p>
        </div>
      </header>
      <div className="toolbar">
        <input
          className="search"
          type="search"
          aria-label="Buscar técnicas"
          placeholder="Buscar técnica..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <span className="result-count">{filtered.length} técnica(s)</span>
      </div>
      <div className="techniques-layout">
        <div className="technique-list">
          {filtered.map((technique) => (
            <button
              key={technique.id}
              className={selectedTechnique.id === technique.id ? 'technique-item active' : 'technique-item'}
              onClick={() => setSelected(technique)}
            >
              <strong>{technique.name}</strong>
              <span>{technique.summary}</span>
            </button>
          ))}
          {filtered.length === 0 && (
            <div className="empty-state compact">
              Nenhuma técnica encontrada para a busca informada.
            </div>
          )}
        </div>
        <article className="technique-detail">
          <span className="pill">Detalhe da técnica</span>
          <h2>{selectedTechnique.name}</h2>
          <p className="lead">{selectedTechnique.summary}</p>
          <div className="technique-sections">
            <section>
              <h3>O que é</h3>
              <p>{selectedTechnique.what}</p>
            </section>
            <section>
              <h3>Benefícios</h3>
              <p>{selectedTechnique.benefits}</p>
            </section>
            <section>
              <h3>Quando usar</h3>
              <p>{selectedTechnique.whenToUse}</p>
            </section>
            <section>
              <h3>Como executar</h3>
              <p>{selectedTechnique.execution}</p>
            </section>
            <section>
              <h3>Cuidados</h3>
              <p>{selectedTechnique.cautions}</p>
            </section>
          </div>
          <div className="notice">
            Técnicas avançadas devem servir ao objetivo da fase. Se o método dificulta controle de carga, técnica ou recuperação, ele está mal encaixado.
          </div>
        </article>
      </div>
    </div>
  )
}
