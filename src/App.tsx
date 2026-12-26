import { useEffect, useState, type FormEvent } from "react";
import {
  createAiCharacter,
  deleteCharacter,
  listCharacters,
  setAiWorkStatus,
  setCharacterArchived
} from "./application/characters";
import {
  validateCharacterName,
  type AiWorkStatus,
  type Character
} from "./domain/character";

const nameErrors: Record<string, string> = {
  empty: "Введите имя персонажа.",
  "invalid-characters": "Разрешены только буквы, цифры и пробелы.",
  "letters-required": "В имени должна быть хотя бы одна буква.",
  "name-taken": "Персонаж с таким именем уже существует."
};

const workStatusLabels: Record<AiWorkStatus, string> = {
  working: "Работает",
  "not-working": "Не работает",
  returning: "Вернётся через время"
};

export default function App() {
  const [characters, setCharacters] = useState<Character[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    setCharacters(await listCharacters());
    setLoading(false);
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationError = validateCharacterName(name);
    if (validationError) {
      setError(nameErrors[validationError]);
      return;
    }
    try {
      await createAiCharacter(name);
      setName("");
      setError("");
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? (nameErrors[cause.message] ?? cause.message) : "Не удалось создать персонажа.");
    }
  }

  async function handleStatusChange(
    character: Character,
    status: AiWorkStatus,
    expectedReturnAt?: string
  ) {
    await setAiWorkStatus(
      character.id,
      status,
      status === "returning" && expectedReturnAt
        ? new Date(expectedReturnAt).toISOString()
        : undefined
    );
    await refresh();
  }

  function toDateTimeLocal(value?: string): string {
    if (!value) return "";
    const date = new Date(value);
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    return local.toISOString().slice(0, 16);
  }

  async function handleArchive(character: Character) {
    await setCharacterArchived(character.id, character.lifecycle === "active");
    await refresh();
  }

  async function handleDelete(character: Character) {
    const confirmed = window.confirm(
      `Удалить персонажа «${character.name}»? Это действие нельзя отменить.`
    );
    if (!confirmed) return;
    await deleteCharacter(character.id);
    await refresh();
  }

  const visibleCharacters = characters.filter((character) =>
    showArchived ? character.lifecycle === "archived" : character.lifecycle === "active"
  );

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-mark">T</div>
        <div className="brand-name">Tragedia</div>
        <nav className="side-nav" aria-label="Основная навигация">
          <button className="nav-item active">Персонажи</button>
          <button className="nav-item" disabled>Комнаты</button>
          <button className="nav-item" disabled>Банк памяти</button>
          <button className="nav-item" disabled>Настройки</button>
        </nav>
        <div className="sidebar-footer">Локальное пространство</div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <div className="eyebrow">УПРАВЛЕНИЕ ПРОСТРАНСТВОМ</div>
            <h1>Персонажи</h1>
          </div>
          <div className="owner-chip"><span className="status-dot" /> Ratatuy</div>
        </header>

        <section className="create-panel">
          <div>
            <h2>Новый персонаж</h2>
            <p>Для создания ИИ-персонажа достаточно имени. Остальное он определит самостоятельно.</p>
          </div>
          <form className="create-form" onSubmit={handleCreate}>
            <label className="sr-only" htmlFor="character-name">Имя персонажа</label>
            <input
              id="character-name"
              value={name}
              onChange={(event) => { setName(event.target.value); setError(""); }}
              placeholder="Имя персонажа"
              autoComplete="off"
              maxLength={60}
            />
            <button type="submit" className="primary-button">Создать</button>
          </form>
          {error && <p className="form-error" role="alert">{error}</p>}
        </section>

        <div className="section-heading">
          <div>
            <h2>{showArchived ? "Архив" : "Все персонажи"}</h2>
            <span className="muted">{visibleCharacters.length} в списке</span>
          </div>
          <button className="text-button" onClick={() => setShowArchived((value) => !value)}>
            {showArchived ? "К активным" : "Открыть архив"}
          </button>
        </div>

        {loading ? (
          <div className="empty-state">Загрузка...</div>
        ) : visibleCharacters.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">◈</div>
            <h3>{showArchived ? "Архив пуст" : "Здесь пока никого нет"}</h3>
            <p>{showArchived ? "Архивированные персонажи появятся здесь." : "Создай первого персонажа — для начала ему нужно только имя."}</p>
          </div>
        ) : (
          <div className="character-list">
            {visibleCharacters.map((character) => (
              <article className="character-card" key={character.id}>
                <div className="avatar">{character.name.slice(0, 1).toUpperCase()}</div>
                <div className="character-info">
                  <div className="character-title-row">
                    <h3>{character.name}</h3>
                    <span className="kind-label">ИИ-ПЕРСОНАЖ</span>
                  </div>
                  <div className="character-meta">ID: {character.id}</div>
                  {character.lifecycle === "active" && (
                    <div className="work-status">
                      <span className={`status-indicator ${character.workStatus ?? "working"}`} />
                      <select
                        aria-label={`Работоспособность ${character.name}`}
                        value={character.workStatus ?? "working"}
                        onChange={(event) => void handleStatusChange(character, event.target.value as AiWorkStatus)}
                      >
                        {Object.entries(workStatusLabels).map(([value, label]) => (
                          <option value={value} key={value}>{label}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  {character.lifecycle === "active" && character.workStatus === "returning" && (
                    <label className="return-time">
                      <span>Ориентировочное возвращение</span>
                      <input
                        type="datetime-local"
                        aria-label={`Ориентировочное возвращение ${character.name}`}
                        value={toDateTimeLocal(character.expectedReturnAt)}
                        onChange={(event) => void handleStatusChange(character, "returning", event.target.value || undefined)}
                      />
                    </label>
                  )}
                  )}
                </div>
                <div className="card-actions">
                  <button className="quiet-button" onClick={() => void handleArchive(character)}>
                    {character.lifecycle === "archived" ? "Восстановить" : "В архив"}
                  </button>
                  <button className="danger-button" onClick={() => void handleDelete(character)}>Удалить</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}