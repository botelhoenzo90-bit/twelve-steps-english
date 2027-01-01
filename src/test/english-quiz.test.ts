import { describe, expect, it } from 'vitest';
import { getQuizLevel, quizQuestions, scoreQuiz } from '@/lib/english-quiz';
describe('Quiz indicativo de inglês', () => {
  it('soma somente respostas corretas e não soma perguntas sem resposta', () => {
    expect(scoreQuiz(quizQuestions.map(q => q.correct))).toBe(10);
    expect(scoreQuiz(quizQuestions.map(() => -1))).toBe(0);
    expect(scoreQuiz([])).toBe(0);
    expect(scoreQuiz([1, 0, 2, -1])).toBe(3);
  });
  it('classifica o resultado sem afirmar certificação ou fluência', () => {
    expect(getQuizLevel(0).title).toBe('Iniciante');
    expect(getQuizLevel(3).title).toBe('Iniciante');
    expect(getQuizLevel(4).title).toBe('Básico em evolução');
    expect(getQuizLevel(6).title).toBe('Básico em evolução');
    expect(getQuizLevel(7).title).toBe('Intermediário');
    expect(getQuizLevel(8).title).toBe('Intermediário');
    expect(getQuizLevel(9).title).toBe('Intermediário avançado');
    expect(getQuizLevel(10).title).toBe('Intermediário avançado');
  });
});
