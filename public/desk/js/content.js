// Everything the desk says about Prasanna lives here. Edit this file to change the words.
export const LINKS = {
  github: 'https://github.com/prasannaraj12',
  linkedin: 'https://www.linkedin.com/in/prasanna-raj-r-0b50a7282/',
  email: 'prasannaraj.pr12@gmail.com',
  resume: '/Prasannaraj_Resume.pdf',
};

export const ME = {
  name: 'Prasanna Raj R',
  unit: 'PR-12',
  role: 'AI / ML Engineer',
  college: 'Sri Sairam College of Engineering',
  city: 'Bengaluru, India',
  intro: 'I am filed here as a robot, but I run on Diet Coke. I study AI and Machine Learning in Bengaluru and build agents that get real work done: multi-agent pipelines, RAG workflows and fine-tuned open models. My whole firmware is three lines long. Learn. Build. Ship.',
};

export const EXPERIENCE = [
  { role: 'Junior AI Engineer Intern', org: 'Crawl Corp India', when: 'Jul 2026 - now',
    text: 'Building CrawlNews and RentYourMate end to end: agent pipelines, LLM fine-tuning and full-stack APIs.' },
  { role: 'Green Intern', org: '1M1B', when: 'Sep - Oct 2025',
    text: 'Data-driven sustainability research and impact modelling.' },
  { role: 'Data Analyst Intern', org: 'NoviTech R&D', when: 'Sep - Oct 2024',
    text: 'Automated data cleaning and reports in Python. Cut preprocessing time by 40%.' },
];

export const HACKATHONS = [
  { name: 'SRIT Hackathon', result: 'standout winner', note: 'with FAKEO' },
  { name: 'Smart India Hackathon 2024', result: 'national finalist', note: '' },
  { name: 'ADVAYA 2K25', result: 'national finalist', note: 'with UrbanBloom AI' },
  { name: 'Vihansa 2025', result: 'national finalist', note: '24-hour sprint' },
  { name: 'iTech AI Innovation 2026', result: 'finalist', note: 'with AgentDB' },
];

export const SCHOOL = { degree: 'B.E. in AI & Machine Learning', where: 'Sri Sairam College of Engineering, VTU', when: '2023 - 2027', cgpa: 'CGPA 7.975 / 10' };

export const CERTS = [
  'Data Visualization, Tata / Forage',
  'Databricks Fundamentals',
  'AI Fundamentals, IBM',
  'Principles of Generative AI, Infosys',
  'Prompt Engineering, IBM',
  'Machine Learning with Python, IBM',
  'Generative AI with watsonx, IBM',
];

export const MORE_PROJECTS = [
  { name: 'UrbanBloom AI', text: 'Smart irrigation: ESP32, soil-moisture sensors and Gemini.' },
  { name: 'Player Re-ID', text: 'Tracks players through crowds with YOLOv5 and DeepSORT.' },
  { name: 'Chest X-ray AI', text: 'U-Net, DenseNet121 and Grad-CAM. Research only, not medical advice.' },
];

export const MODULES = [
  ['agents', 'LangGraph, LangChain, RAG, tool calling, ChromaDB'],
  ['fine-tuning', 'LoRA, QLoRA, PEFT, Unsloth, TRL, bitsandbytes'],
  ['ml', 'PyTorch, Transformers, XGBoost, NLP'],
  ['languages', 'Python, SQL, TypeScript, JavaScript'],
  ['servers', 'FastAPI, Node.js, Express, Docker'],
  ['databases', 'PostgreSQL, SQLite, Convex'],
  ['apps', 'React, Flutter, Vite, Tailwind CSS'],
  ['everyday', 'Git, GitHub, n8n, Pandas, Matplotlib'],
];

export const PROJECTS = [
  { id: 'agentdb', tab: 'AgentDB', url: 'agentdb.local', code: 'https://github.com/prasannaraj12/AgentDB',
    play: 'Pick a question. Watch the agent answer it.', hello: 'Ask me anything. Well, one of these four.',
    title: ['Ask your database', 'in plain English.'],
    stats: [['5', 'custom tools'], ['< 2 s', 'to an answer'], ['50+', 'queries tested']],
    why: 'Getting one number out of a database usually means knowing SQL, finding the right table, then building the chart yourself.',
    how: 'AgentDB reads the schema, writes and checks the SQL, runs it, then draws the chart and explains what it found.',
    flow: ['Question', 'Read schema', 'Write SQL', 'Draw chart', 'Explain'],
    made: 'LangGraph, LangChain, Python, FastAPI, SQLite, React, Docker' },
  { id: 'qwen', tab: 'Qwen fine-tune', url: 'qwen-qlora.local', code: null,
    play: 'Press train, or drag the slider yourself.', hello: 'I was trained on worse hardware than this.',
    title: ['A big model,', 'taught on a small GPU.'],
    stats: [['4-bit', 'quantization'], ['60%+', 'less GPU memory'], ['QLoRA', 'adapters']],
    why: 'Open models give generic answers, and training them fully needs more GPU memory than most of us have.',
    how: 'I fine-tuned an open-weight Qwen model from dataset to deployment. Only small LoRA adapters are trained, on top of a 4-bit base.',
    flow: ['Qwen base', 'Format data', '4-bit load', 'Train LoRA', 'Merge, deploy'],
    made: 'Qwen, Unsloth, TRL, PEFT, Transformers, bitsandbytes, PyTorch' },
  { id: 'crawlnews', tab: 'CrawlNews', url: 'crawlnews.local', code: null,
    play: 'Six robots turn a noisy feed into one front page.', hello: 'Quiet please. Journalism is happening.',
    title: ['Six agents read the news', 'so you can read less.'],
    stats: [['31', 'RSS feeds'], ['6', 'agents'], ['15 min', 'cycle']],
    why: 'The same story arrives from ten places, and someone still has to work out which parts are true.',
    how: 'Each agent has one job: collect, remove duplicates, filter, check facts, then summarise. It runs by itself every 15 minutes.',
    flow: ['Collect', 'De-duplicate', 'Filter', 'Fact-check', 'Summarise'],
    made: 'Node.js, Express, TypeScript, SQLite, Playwright, React', note: 'Built at Crawl Corp.' },
  { id: 'rentyourmate', tab: 'RentYourMate', url: 'rentyourmate.local', code: null,
    play: 'You are the safety check. Compare the two faces.', hello: 'Look closely. Robots all look alike, apparently.',
    title: ['Good company,', 'checked first.'],
    stats: [['KYC', 'and selfie check'], ['Escrow', 'payments'], ['1', 'app, Flutter']],
    why: 'Finding a platonic companion for an event or a trip is easy. Knowing they are who they say they are is not.',
    how: 'Every profile is verified before it can be booked, and payment is held in escrow through Razorpay.',
    flow: ['Sign up', 'KYC + selfie', 'Search nearby', 'Book a slot', 'Escrow'],
    made: 'Flutter, Node.js, Express, PostgreSQL, Firebase, Razorpay, OpenStreetMap', note: 'Built at Crawl Corp.' },
  { id: 'trustcv', tab: 'Trust-CV', url: 'trust-cv.local', code: 'https://github.com/prasannaraj12/Block-Sentinal',
    play: 'Draw on a picture and try to get away with it.', hello: 'Go on. Change something. I dare you.',
    title: ['Has anyone touched', 'this image?'],
    stats: [['210 / 210', 'tests passing'], ['< 240 ms', 'to verify'], ['0', 'network needed']],
    why: 'A vision model is only as honest as its images. A quiet edit in the data can change what it sees.',
    how: 'Trust-CV fingerprints every image and links the fingerprints into a signed chain. Change one pixel and the chain breaks. It works fully offline.',
    flow: ['Image in', 'Hash', 'Sign', 'Verify', 'Report'],
    made: 'Python, OpenCV, PyTorch, cryptographic verification' },
  { id: 'satquery', tab: 'SATQuery', url: 'satquery.local', code: 'https://github.com/prasannaraj12/SATQuery',
    play: 'Switch the band, tap the map, or ask.', hello: 'I can see your house from here. Just kidding. Maybe.',
    title: ['Ask a satellite photo', 'a question.'],
    stats: [['VQA', 'and captions'], ['ResNet-18', 'backbone'], ['BigEarthNet', 'dataset']],
    why: 'Satellite images carry bands the eye cannot see, and reading them normally takes a mapping expert.',
    how: 'SATQuery takes the extra bands in through a custom stem, joins them with your question, and answers in words.',
    flow: ['Bands in', 'Custom stem', 'ResNet-18', 'Join question', 'Answer'],
    made: 'PyTorch, ResNet-18, BigEarthNet, vision-language models' },
  { id: 'fakeo', tab: 'FAKEO', url: 'fakeo.local', code: null,
    play: 'Five posts. You against the detector.', hello: 'Trust nothing. Especially forwards.',
    title: ['Real news,', 'or really not?'],
    stats: [['Text', 'and screenshots'], ['XGBoost', 'classifier'], ['Winner', 'SRIT Hackathon']],
    why: 'Fake news travels as screenshots, so a filter that only reads text misses it.',
    how: 'FAKEO pulls the words out of an image, checks the names in them, and scores the writing style with XGBoost.',
    flow: ['Upload', 'Read text', 'Find names', 'TF-IDF', 'Score'],
    made: 'XGBoost, TF-IDF, spaCy, pytesseract, Flask, Python' },
];
