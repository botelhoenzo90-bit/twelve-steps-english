export const quizQuestions = [
  { prompt: 'Complete: “Hello! My name ___ Julia.”', options: ['are', 'is', 'am', 'be'], correct: 1, explanation: 'Usamos “is” com “my name”: My name is Julia.' },
  { prompt: 'Como você diria “Eu gosto de música”?', options: ['I like music.', 'I am music.', 'I likes music.', 'I liking music.'], correct: 0, explanation: 'Com “I”, usamos o verbo na forma base: I like music.' },
  { prompt: 'Complete: “She ___ to work every day.”', options: ['go', 'going', 'goes', 'gone'], correct: 2, explanation: 'No presente simples, acrescentamos -s ao verbo com he, she e it: she goes.' },
  { prompt: 'No café, como pedir algo de forma educada?', options: ['You give coffee.', 'I coffee want.', 'Coffee is me.', 'Could I have a coffee, please?'], correct: 3, explanation: '“Could I have …, please?” é uma maneira educada de fazer um pedido.' },
  { prompt: 'Complete: “We ___ a movie last night.”', options: ['watch', 'watched', 'watching', 'have watch'], correct: 1, explanation: '“Last night” indica passado concluído. O passado de watch é watched.' },
  { prompt: 'O que significa “I’m looking forward to the trip”?', options: ['Estou procurando a viagem.', 'Estou voltando da viagem.', 'Estou ansioso pela viagem.', 'Estou atrasado para a viagem.'], correct: 2, explanation: '“Look forward to” expressa expectativa positiva por algo que vai acontecer.' },
  { prompt: 'Complete: “I have lived here ___ 2020.”', options: ['since', 'for', 'during', 'at'], correct: 0, explanation: '“Since” indica o ponto inicial de uma situação que continua no presente.' },
  { prompt: 'Complete: “If I had more time, I ___ travel more.”', options: ['will', 'can', 'did', 'would'], correct: 3, explanation: 'Uma hipótese com if + passado usa would na outra parte: I would travel more.' },
  { prompt: 'Qual frase mantém o sentido de “Despite the rain, we went out”?', options: ['Because it rained, we stayed in.', 'Although it was raining, we went out.', 'We went out before it rained.', 'We never go out in the rain.'], correct: 1, explanation: 'Despite e although expressam contraste: apesar da chuva, nós saímos.' },
  { prompt: 'Complete: “By the time we arrived, the meeting ___.”', options: ['starts', 'has starting', 'had already started', 'will start'], correct: 2, explanation: 'O past perfect indica algo que aconteceu antes de outro momento no passado.' },
];

export function scoreQuiz(answers: readonly number[]) {
  return quizQuestions.reduce((score, question, index) => score + (answers[index] === question.correct ? 1 : 0), 0);
}

export function getQuizLevel(score: number) {
  if (score <= 3) return { title: 'Iniciante', label: 'Construindo sua base', description: 'Seu melhor ponto de partida são os fundamentos: palavras essenciais, frases simples e contato frequente com o idioma.', module: 'Fundamentos do Inglês' };
  if (score <= 6) return { title: 'Básico em evolução', label: 'Pronto para dar o próximo passo', description: 'Você já reconhece estruturas importantes. Reforce a gramática do dia a dia e pratique escuta e conversação em situações simples.', module: 'Gramática na Prática' };
  if (score <= 8) return { title: 'Intermediário', label: 'Transforme conhecimento em comunicação', description: 'Você demonstrou familiaridade com diferentes estruturas. Amplie seu vocabulário e pratique conversas com mais contexto e autonomia.', module: 'Conversação Intermediária' };
  return { title: 'Intermediário avançado', label: 'Refine sua comunicação', description: 'Você teve um ótimo desempenho nestas questões. Trabalhe nuances, expressões e argumentos, sem deixar de avaliar sua escuta e fala.', module: 'Inglês Avançado' };
}
