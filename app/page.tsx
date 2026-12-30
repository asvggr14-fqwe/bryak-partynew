
'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import Host from './Host';

type Player = {
  id: string;
  room_code: string;
  nickname: string;
  score: number;
  buzzed_at: string | null;
};

type Room = {
  code: string;
  status: string;
  question: string;
  answer: string;
  question_no: number;
  host_token: string;
};

type HostMood = 'idle' | 'happy' | 'tease' | 'shock';

const demoQuestions = [
  { question: 'Как называется столица Казахстана?', answer: 'Астана' },
  { question: 'Сколько будет 7 × 8?', answer: '56' },
  { question: 'Какой океан самый большой?', answer: 'Тихий океан' },
  { question: 'Сколько дней в високосном году?', answer: '366' },
  { question: 'Сколько планет в Солнечной системе?', answer: '8' },
  { question: 'Как называется самая высокая гора мира?', answer: 'Эверест' },
  { question: 'Какой газ нужен человеку для дыхания?', answer: 'Кислород' },
  { question: 'Сколько сторон у шестиугольника?', answer: '6' }
];

const makeCode = () =>
  Math.random().toString(36).slice(2, 6).toUpperCase();

export default function Home() {
  const [mode, setMode] = useState<'home' | 'host' | 'player'>('home');
  const [room, setRoom] = useState<Room | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [nickname, setNickname] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [playerId, setPlayerId] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [buzzBusy, setBuzzBusy] = useState(false);

  const [hostMessage, setHostMessage] = useState(
    'Ну что, гении? Готовы показать, на что способны?'
  );
  const [hostMood, setHostMood] = useState<HostMood>('idle');
  const [hostSpeaking, setHostSpeaking] = useState(false);

  const configured = !!supabase;

  const sortedPlayers = useMemo(
    () =>
      [...players].sort(
        (a, b) =>
          b.score - a.score ||
          (a.buzzed_at ?? '').localeCompare(b.buzzed_at ?? '')
      ),
    [players]
  );

  // Вход по QR-коду
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('room');

    if (code) {
      setRoomCode(code.toUpperCase());
      setMode('player');
    }
  }, []);

  // Голос ведущего
  function speak(
    text: string,
    mood: HostMood = 'idle'
  ) {
    setHostMessage(text);
    setHostMood(mood);

    if (!('speechSynthesis' in window)) {
      setMessage('Браузер не поддерживает озвучку.');
      return;
    }

    window.speechSynthesis.cancel();

    const voice = new SpeechSynthesisUtterance(text);
    voice.lang = 'ru-RU';
    voice.rate = 0.95;
    voice.pitch = mood === 'happy' ? 1.08 : 0.95;
    voice.volume = 1;

    voice.onstart = () => setHostSpeaking(true);
    voice.onend = () => setHostSpeaking(false);
    voice.onerror = () => setHostSpeaking(false);

    window.speechSynthesis.speak(voice);
  }

  async function loadRoom(code: string) {
    if (!supabase) return;

    const { data, error } = await supabase
      .from('rooms')
      .select('*')
      .eq('code', code)
      .maybeSingle();

    if (error) {
      setMessage(error.message);
      return;
    }

    if (data) setRoom(data as Room);
  }

  async function loadPlayers(code: string) {
    if (!supabase) return;

    const { data, error } = await supabase
      .from('players')
      .select('*')
      .eq('room_code', code)
      .order('score', { ascending: false });

    if (error) {
      setMessage(error.message);
      return;
    }

    if (data) setPlayers(data as Player[]);
  }

  // Обновление комнаты и игроков в реальном времени
  useEffect(() => {
    if (!room?.code || !supabase) return;

    const code = room.code;

    const channel = supabase
      .channel(`room-${code}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'players',
          filter: `room_code=eq.${code}`
        },
        () => loadPlayers(code)
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'rooms',
          filter: `code=eq.${code}`
        },
        () => loadRoom(code)
      )
      .subscribe();

    loadPlayers(code);

    return () => {
      if (supabase) supabase.removeChannel(channel);
    };
  }, [room?.code]);

  async function createRoom() {
    if (!supabase) {
      setMessage('Сначала подключим Supabase.');
      return;
    }

    setBusy(true);
    setMessage('');

    const code = makeCode();
    const token = crypto.randomUUID();

    const { data, error } = await supabase
      .from('rooms')
      .insert({
        code,
        status: 'lobby',
        question: '',
        answer: '',
        question_no: -1,
        host_token: token
      })
      .select()
      .single();

    setBusy(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setPlayers([]);
    setRoom(data as Room);
    setMode('host');

    speak(
      'Добро пожаловать на BRYAK PARTY! Собирайте команду, сегодня кому-то придётся краснеть!',
      'happy'
    );
  }

  async function joinRoom() {
    if (!supabase) {
      setMessage('Сначала подключим Supabase.');
      return;
    }

    if (!nickname.trim() || !roomCode.trim()) {
      setMessage('Введи имя и код комнаты.');
      return;
    }

    setBusy(true);
    setMessage('');

    const code = roomCode.trim().toUpperCase();

    const { data: found, error: roomError } = await supabase
      .from('rooms')
      .select('*')
      .eq('code', code)
      .maybeSingle();

    if (roomError || !found) {
      setBusy(false);
      setMessage('Комната не найдена. Проверь код.');
      return;
    }

    const { data, error } = await supabase
      .from('players')
      .insert({
        room_code: code,
        nickname: nickname.trim(),
        score: 0,
        buzzed_at: null
      })
      .select()
      .single();

    setBusy(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setRoom(found as Room);
    setPlayerId(data.id);
    setMode('player');

    window.history.replaceState({}, '', '/');
  }

  async function startQuestion() {
    if (!supabase || !room || busy) return;

    setBusy(true);
    setMessage('');

    const next = (room.question_no + 1) % demoQuestions.length;
    const q = demoQuestions[next];

    const { error } = await supabase
      .from('rooms')
      .update({
        status: 'question',
        question: q.question,
        answer: q.answer,
        question_no: next
      })
      .eq('code', room.code);

    if (error) {
      setMessage(error.message);
      setBusy(false);
      return;
    }

    const { error: resetError } = await supabase
      .from('players')
      .update({ buzzed_at: null })
      .eq('room_code', room.code);

    if (resetError) setMessage(resetError.message);

    setBusy(false);

    speak(
      `Внимание, народ! Вопрос номер ${next + 1}! ${q.question} Ну-ка, посмотрим, у кого сегодня голова работает!`,
      'happy'
    );
  }

  async function buzz() {
    if (!supabase || !room || !playerId || buzzBusy) return;
    if (room.status !== 'question') return;

    setBuzzBusy(true);
    setMessage('');

    const { data: first, error: checkError } = await supabase
      .from('players')
      .select('id')
      .eq('room_code', room.code)
      .not('buzzed_at', 'is', null)
      .order('buzzed_at', { ascending: true })
      .limit(1)
      .maybeSingle();

    if (checkError) {
      setMessage(checkError.message);
      setBuzzBusy(false);
      return;
    }

    if (first) {
      setMessage('Кто-то уже успел нажать первым!');
      setBuzzBusy(false);
      return;
    }

    const { data, error } = await supabase
      .from('players')
      .update({ buzzed_at: new Date().toISOString() })
      .eq('id', playerId)
      .is('buzzed_at', null)
      .select()
      .maybeSingle();

    if (error) {
      setMessage(error.message);
    } else if (!data) {
      setMessage('Кто-то уже нажал первым!');
    } else {
      setMessage('Есть! Ждём ведущего.');
    }

    setBuzzBusy(false);
  }

  async function award(player: Player, points: number) {
    if (!supabase) return;

    const { error } = await supabase
      .from('players')
      .update({
        score: player.score + points,
        buzzed_at: null
      })
      .eq('id', player.id);

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage(
      `${player.nickname}: ${points > 0 ? '+1 балл' : 'без балла'}`
    );

    if (points > 0) {
      speak(
        `Красавчик, ${player.nickname}! Вот это реакция! Плюс один балл! Остальные, вы там уснули?`,
        'happy'
      );
    } else {
      speak(
        `Ой-ой-ой, ${player.nickname}! Уверенности было на миллион, а ответ оказался мимо!`,
        'tease'
      );
    }

    await loadPlayers(player.room_code);
  }

  return (
    <main className="shell">
      <header className="top">
        <div className="brand">
          <span className="logo">Б!</span>
          <span>BRYAK <b>PARTY</b></span>
        </div>
        <span className="pill">БЕСПЛАТНАЯ ВЕРСИЯ · MVP</span>
      </header>

      {mode === 'home' && (
        <section className="hero">
          <Host
            message={hostMessage}
            mood={hostMood}
            speaking={hostSpeaking}
          />

          <div className="eyebrow">ВЕЧЕРИНКА НАЧИНАЕТСЯ ЗДЕСЬ</div>
          <h1>Кто тут<br /><em>самый умный?</em></h1>
          <p>
            Один экран для всех. Телефоны вместо пультов.
            Победитель — один, оправдания — у остальных.
          </p>
          <div className="actions">
            <button className="primary" disabled={busy} onClick={createRoom}>
              {busy ? 'Создаём...' : '＋ Создать комнату'}
            </button>
            <button className="secondary" onClick={() => setMode('player')}>
              Войти в игру →
            </button>
          </div>
          <div className="hint">
            Ведущий открывает игру на телевизоре, остальные заходят со смартфонов.
          </div>
        </section>
      )}

      {mode === 'player' && !room && (
        <section className="panel narrow">
          <button className="back" onClick={() => setMode('home')}>
            ← Назад
          </button>
          <div className="eyebrow">ПОДКЛЮЧЕНИЕ ИГРОКА</div>
          <h2>Залетай в игру</h2>

          <label>Твой никнейм</label>
          <input
            value={nickname}
            onChange={e => setNickname(e.target.value)}
            placeholder="Например, Шеф-повар"
            maxLength={20}
          />

          <label>Код комнаты</label>
          <input
            value={roomCode}
            onChange={e => setRoomCode(e.target.value.toUpperCase())}
            placeholder="Например, A7KQ"
            maxLength={4}
          />

          <button className="primary full" disabled={busy} onClick={joinRoom}>
            {busy ? 'Подключаемся...' : 'Подключиться'}
          </button>
        </section>
      )}

      {room && mode === 'host' && (
        <section className="game">
          <Host
            message={hostMessage}
            mood={hostMood}
            speaking={hostSpeaking}
          />

          <div className="gamebar">
            <span>КОМНАТА <b>{room.code}</b></span>
            <span>{players.length} ИГРОКОВ</span>
          </div>

          <div className="questionbox">
            <div className="eyebrow">
              {room.status === 'lobby'
                ? 'ЖДЁМ ИГРОКОВ'
                : `ВОПРОС ${room.question_no + 1}`}
            </div>

            <h2>
              {room.status === 'lobby'
                ? 'Собираем команду!'
                : room.question}
            </h2>

            {room.status === 'lobby' && (
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(
                  window.location.origin + '/?room=' + room.code
                )}`}
                alt="QR-код комнаты"
                width="220"
                height="220"
              />
            )}

            <p>
              {room.status === 'lobby'
                ? 'Пусть друзья отсканируют QR-код или введут код комнаты.'
                : 'Кто первым знает ответ — жми кнопку на телефоне!'}
            </p>

            <button
              className="secondary"
              onClick={() =>
                speak(
                  room.status === 'lobby'
                    ? 'Народ, подключаемся! Не стесняемся, мозги сегодня пригодятся!'
                    : room.question,
                  'happy'
                )
              }
            >
              🔊 Повторить речь ведущего
            </button>

            <button className="primary" disabled={busy} onClick={startQuestion}>
              {busy
                ? 'Подожди...'
                : room.status === 'lobby'
                  ? 'Начать игру →'
                  : 'Следующий вопрос →'}
            </button>
          </div>

          <div className="scoreboard">
            <h3>ТАБЛИЦА ЛИДЕРОВ</h3>
            {sortedPlayers.length ? (
              sortedPlayers.map((p, i) => (
                <div className="scoreline" key={p.id}>
                  <span>
                    <b className="rank">{i + 1}</b>
                    {p.nickname}
                  </span>
                  <b>{p.score}</b>
                </div>
              ))
            ) : (
              <div className="empty">
                Пока никого. Неужели ты один пришёл? 😅
              </div>
            )}
          </div>

          {room.status === 'question' && (
            <div className="answerbox">
              <div className="eyebrow">ПЕРВЫМ НАЖАЛИ</div>
              {sortedPlayers
                .filter(p => p.buzzed_at)
                .map(p => (
                  <div className="scoreline" key={p.id}>
                    <span>{p.nickname}</span>
                    <span className="award">
                      <button onClick={() => award(p, 1)}>Верно +1</button>
                      <button
                        className="secondary small"
                        onClick={() => award(p, 0)}
                      >
                        Мимо
                      </button>
                    </span>
                  </div>
                ))}
            </div>
          )}
        </section>
      )}

      {room && mode === 'player' && (
        <section className="panel playerpanel">
          <div className="eyebrow">КОМНАТА {room.code}</div>
          <h2>Ты в игре, {nickname}!</h2>

          {room.status === 'question' ? (
            <>
              <div className="playerquestion">{room.question}</div>
              <button
                className="buzz"
                disabled={buzzBusy}
                onClick={buzz}
              >
                {buzzBusy ? '...' : 'ЖМАК!'}
              </button>
            </>
          ) : (
            <div className="waiting">
              Ждём вопрос от ведущего…<span>👀</span>
            </div>
          )}

          <div className="myrank">
            Твой счёт: {players.find(p => p.id === playerId)?.score ?? 0}
          </div>
        </section>
      )}

      {message && <div className="toast">{message}</div>}

      {!configured && mode === 'home' && (
        <section className="setup">
          <h3>Чтобы оживить игру, подключим бесплатную базу</h3>
          <p>
            Нужен один бесплатный проект Supabase. Это займёт несколько минут.
            Инструкция и SQL уже подготовлены в архиве проекта.
          </p>
        </section>
      )}

      <footer>
        BRYAK PARTY <span>·</span> Сделано для шумных компаний
      </footer>
    </main>
  );
}
