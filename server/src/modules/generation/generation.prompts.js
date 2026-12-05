const JSON_ONLY = 'IMPORTANT: Return ONLY a valid JSON array. No markdown, no explanation, no code blocks.';

const FLASHCARD_RULES = `STRICT RULES:
1. If the content is a vocabulary list or table (e.g. columns like No., Word, Meaning), extract EVERY item — do NOT skip any — in the EXACT SAME ORDER, one flashcard per row.
2. Otherwise (an article, exam, slides, manual…), extract only the words and phrases worth studying: domain terms, advanced or less common vocabulary, useful collocations. Skip basic words (e.g. "which", "two", "the", "use"), names, numbers and code. Return at most 80 items, most useful first, without duplicates.
3. If Vietnamese translations or meanings are already present, USE THEM in the "translation" field — do not make up new ones.
4. All values are JSON strings (wrap IPA in quotes too).

For each item, provide:
- word: the English word or phrase (exactly as written)
- definition: clear English definition
- translation: Vietnamese translation (use the existing one if available)
- pronunciation: IPA phonetic transcription
- example_sentence: a natural example sentence using the word

${JSON_ONLY}

Example:
[{"word":"souvenir","definition":"An object kept as a reminder of a place or event","translation":"quà lưu niệm","pronunciation":"/ˌsuː.vəˈnɪr/","example_sentence":"I bought a souvenir from the gift shop."}]`;

const QUIZ_RULES = `STRICT RULES:
1. Extract EVERY question.
2. For each question, extract its text, all options, the correct answer(s), and the explanation if provided.
3. Determine if the question is SINGLE_CHOICE (only 1 correct answer) or MULTIPLE_CHOICE (more than 1 correct answer).
4. "options" must be an array of strings (the option text without the A), B), C) prefix).
5. "correctAnswers" must be an array of zero-based indices of the correct options.
6. "explanation" contains the explanation if provided, otherwise an empty string.

${JSON_ONLY}

Example:
[{"questionText":"Which two statements are true about the tools used to configure Oracle Net Services?","options":["Oracle Net Manager can be used to locally configure naming methods on a database server.","Oracle Net Manager can be used to centrally configure listeners on any database server target.","Enterprise Manager Cloud Control can be used to centrally configure net service names for any database server target.","The lsnrctl utility requires a listener.ora file to exist before it is started."],"correctAnswers":[0,2],"explanation":"Oracle Net Services provides user interface tools...","questionType":"MULTIPLE_CHOICE"}]`;

const flashcards = ({ text, image }) =>
  image
    ? `You are a vocabulary extraction engine. Look at this image carefully and turn its English vocabulary into flashcards.\n\n${FLASHCARD_RULES}`
    : `You are a vocabulary extraction engine. Turn the English vocabulary in the text below into flashcards.\n\n${FLASHCARD_RULES}\n\nText to extract from:\n${text}`;

const exercises = (cards) => `You are an English language exercise creator. Create practice exercises for these vocabulary words:

${cards.map((c) => `${c.word} - ${c.definition}`).join('\n')}

For each word, create TWO exercises:
1. A multiple_choice question (4 options, only 1 correct)
2. A fill_blank question (sentence with a blank ___ where the word should go)

${JSON_ONLY}

Format:
[
  {"word":"accomplish","type":"multiple_choice","question":"What does 'accomplish' mean?","options":["To fail at something","To succeed in doing something","To start something","To avoid something"],"correct_answer":"To succeed in doing something"},
  {"word":"accomplish","type":"fill_blank","question":"She managed to ___ all her goals before the deadline.","options":null,"correct_answer":"accomplish"}
]`;

const quiz = ({ text, image }) => {
  const intro = 'You are an expert at extracting and formatting multiple-choice questions into a structured JSON array.';
  return image
    ? `${intro} Extract every question shown in this image.\n\n${QUIZ_RULES}`
    : `${intro} Extract all questions from the text below.\n\n${QUIZ_RULES}\n\nText to extract from:\n${text}`;
};

module.exports = { flashcards, exercises, quiz };
