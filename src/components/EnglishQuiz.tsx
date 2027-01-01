import { useRef, useState } from 'react';
import { ArrowRight, ArrowLeft, Check, RotateCcw, Sparkles, Target, Trophy } from 'lucide-react';
import { getQuizLevel, quizQuestions, scoreQuiz } from '@/lib/english-quiz';

export function EnglishQuiz() {
  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);
  const [review, setReview] = useState(false);
  const [profileStep, setProfileStep] = useState(-1);
  const [profileAnswers, setProfileAnswers] = useState<number[]>([]);
  const profileQuestions = [
    { prompt: 'Como você avalia seu contato atual com o inglês?', options: ['Estou começando do zero', 'Conheço algumas palavras e frases', 'Consigo entender e formar frases simples', 'Já converso, mas quero ganhar fluência'] },
    { prompt: 'Em quais situações você se sente mais preparado?', options: ['Ainda não consigo me comunicar', 'Apresentações e frases do dia a dia', 'Conversas simples e situações comuns', 'Conversas mais longas, trabalho ou viagens'] },
  ];
  const titleRef = useRef<HTMLHeadingElement>(null);
  const question = quizQuestions[step];
  const profileQuestion = profileQuestions[profileStep];
  const score = scoreQuiz(answers);
  const level = getQuizLevel(score);
  const focusTitle = () => requestAnimationFrame(() => titleRef.current?.focus());
  const restart = () => { setAnswers([]); setStep(0); setFinished(false); setReview(false); setProfileStep(0); setProfileAnswers([]); setStarted(true); focusTitle(); };
  return <section id="quiz" className="english-section quiz-section">
    <div className="english-container quiz-layout">
      <div className="quiz-copy"><span className="eyebrow"><Sparkles size={16} /> SEU PONTO DE PARTIDA</span><h2>O seu inglês está <br />em que <em>nível?</em></h2><p>Troque o “acho que sei” por um primeiro direcionamento. Conte um pouco sobre sua experiência e responda a 10 questões. Ao final, veja seu resultado e um caminho para continuar aprendendo.</p><div className="quiz-points" aria-hidden="true"></div></div>
      <div className="quiz-card">
        {!started ? <div className="quiz-intro"><div className="quiz-symbol"><Target size={38} /></div><span className="mini-label">LET’S FIND YOUR START</span><h3>Descubra seu ponto de partida.</h3><p>Responda com tranquilidade e escolha a alternativa que mais combina com você. Se ainda não souber, tudo bem: o teste também ajuda a identificar por onde começar.</p><button className="english-button red-button" onClick={() => {setStarted(true); setProfileStep(0); focusTitle();}}>Começar meu teste de nível <ArrowRight size={19} /></button><small>Sem pressão, sem cronômetro. Faça no seu ritmo.</small></div>
        : finished ? <div className="quiz-result" aria-live="polite"><div className="quiz-symbol"><Trophy size={36} /></div><span className="mini-label">SEU RESULTADO INDICATIVO</span><h3 ref={titleRef} tabIndex={-1}>{level.title}</h3><span className="score-chip">{score} de {quizQuestions.length} respostas corretas</span><h4>{level.label}</h4><p>{level.description}</p><div className="recommended"><BookLabel /> Comece explorando: <strong>{level.module}</strong></div><a className="english-button blue-button" href="#modulos">Explorar a trilha <ArrowRight size={18} /></a><div className="quiz-result-actions"><button onClick={() => setReview(!review)}>{review ? 'Ocultar revisão' : 'Revisar respostas'}</button><button onClick={restart}><RotateCcw size={15} /> Refazer quiz</button></div>{review && <div className="quiz-review">{quizQuestions.map((q, i) => <div key={q.prompt}><strong>{i + 1}. {answers[i] === q.correct ? 'Resposta correta' : 'Vamos aprender'}</strong><p>{q.prompt}</p><span>Sua resposta: {answers[i] === -1 ? 'Não sei ainda' : q.options[answers[i] ?? -1]}</span><p><b>Correta: {q.options[q.correct]}</b><br />{q.explanation}</p></div>)}</div>}</div>
        : profileStep >= 0 && profileQuestion ? <div className="quiz-question profile-question"><div className="quiz-top"><span>ANTES DO TESTE</span><span>{profileStep + 1} / 2</span></div><div className="quiz-progress"><span style={{width: `${(profileStep + 1) * 50}%`}} /></div><span className="mini-label">CONHECENDO SEU PONTO DE PARTIDA</span><h3 ref={titleRef} tabIndex={-1}>{profileQuestion.prompt}</h3><fieldset><legend className="sr-only">Escolha a opção que mais combina com você</legend>{profileQuestion.options.map((option, i) => <label className={`quiz-option ${profileAnswers[profileStep] === i ? "selected" : ""}`} key={option}><input type="radio" name={`profile-${profileStep}`} checked={profileAnswers[profileStep] === i} onChange={() => setProfileAnswers(previous => { const next = [...previous]; next[profileStep] = i; return next; })} /><span className="option-letter">{String.fromCharCode(65 + i)}</span><span>{option}</span>{profileAnswers[profileStep] === i && <Check size={18} />}</label>)}</fieldset><div className="quiz-bottom"><button className="quiz-back" disabled={profileStep === 0} onClick={() => setProfileStep(profileStep - 1)}><ArrowLeft size={17} /> Voltar</button><button className="english-button blue-button" disabled={profileAnswers[profileStep] === undefined} onClick={() => {if (profileStep === profileQuestions.length - 1) setProfileStep(2); else setProfileStep(profileStep + 1);}}>{profileStep === profileQuestions.length - 1 ? "Começar questões em inglês" : "Continuar"}<ArrowRight size={17} /></button></div></div>
        : question && <div className="quiz-question"><div className="quiz-top"><span>PERGUNTA {String(step + 1).padStart(2, '0')}</span><span>{step + 1} / {quizQuestions.length}</span></div><div className="quiz-progress" role="progressbar" aria-label="Progresso do quiz" aria-valuemin={0} aria-valuemax={10} aria-valuenow={step + 1}><span style={{width: `${(step + 1) * 10}%`}} /></div><h3 ref={titleRef} tabIndex={-1}>{question.prompt}</h3><fieldset><legend className="sr-only">Escolha uma resposta</legend>{[...question.options, 'Não sei ainda'].map((option, i) => { const value = i === question.options.length ? -1 : i; return <label className={`quiz-option ${answers[step] === value ? 'selected' : ''}`} key={option}><input type="radio" name={`question-${step}`} checked={answers[step] === value} onChange={() => setAnswers(previous => { const next = [...previous]; next[step] = value; return next; })} /><span className="option-letter">{i === 4 ? '?' : String.fromCharCode(65 + i)}</span><span>{option}</span>{answers[step] === value && <Check size={18} />}</label>; })}</fieldset><div className="quiz-bottom"><button className="quiz-back" disabled={step === 0} onClick={() => {setStep(step - 1); focusTitle();}}><ArrowLeft size={17} /> Voltar</button><button className="english-button blue-button" disabled={answers[step] === undefined} onClick={() => {if (step === quizQuestions.length - 1) setFinished(true); else setStep(step + 1); focusTitle();}}>{step === quizQuestions.length - 1 ? 'Ver meu resultado' : 'Próxima pergunta'}<ArrowRight size={17} /></button></div></div>}
      </div>
    </div>
  </section>;
}
function BookLabel() { return <Target size={18} />; }
