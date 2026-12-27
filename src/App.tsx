import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  createAiCharacter, deleteCharacter, listCharacters, setAiWorkStatus, setCharacterArchived
} from "./application/characters";
import { addPersonalMemory, listPersonalMemory, updateMemoryStatus } from "./application/memory";
import { addRoomMember, createRoom, deleteRoom, listRoomMembers, listRooms, removeRoomMember } from "./application/rooms";
import RoomChat from "./components/RoomChat";
import type { Room, RoomMembership } from "./domain/room";
import { validateCharacterName, type AiWorkStatus, type Character } from "./domain/character";
import type { MemoryEntry, MemoryEntryStatus, MemoryEntryType } from "./domain/memory";

const nameErrors: Record<string, string> = {
  empty: "Введите имя персонажа.",
  "invalid-characters": "Разрешены только буквы, цифры и пробелы.",
  "letters-required": "В имени должна быть хотя бы одна буква.",
  "name-taken": "Персонаж с таким именем уже существует."
};
const workStatusLabels: Record<AiWorkStatus, string> = {
  working: "Работает", "not-working": "Не работает", returning: "Вернётся через время"
};
const typeLabels: Record<MemoryEntryType, string> = {
  fact: "Факт", opinion: "Мнение", event: "Событие", decision: "Решение",
  proposal: "Предложение", assumption: "Предположение"
};
const statusLabels: Record<MemoryEntryStatus, string> = {
  proposed: "Предложено", confirmed: "Подтверждено", active: "Актуально",
  outdated: "Устарело", cancelled: "Отменено", rejected: "Отклонено"
};

export default function App() {
  const [characters, setCharacters] = useState<Character[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<"characters" | "memory" | "rooms">("characters");
  const [selectedCharacterId, setSelectedCharacterId] = useState("");
  const [entries, setEntries] = useState<MemoryEntry[]>([]);
  const [memoryLoading, setMemoryLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [draftContent, setDraftContent] = useState("");
  const [draftType, setDraftType] = useState<MemoryEntryType>("fact");
  const [ownerWasAsked, setOwnerWasAsked] = useState(false);
  const [memoryError, setMemoryError] = useState("");
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState("");
  const [roomMembers, setRoomMembers] = useState<RoomMembership[]>([]);
  const [roomName, setRoomName] = useState("");
  const [roomDescription, setRoomDescription] = useState("");
  const [memberToAdd, setMemberToAdd] = useState("");
  const [roomError, setRoomError] = useState("");

  async function refresh() {
    const rows = await listCharacters();
    setCharacters(rows);
    setLoading(false);
    if (!selectedCharacterId && rows.some((row) => row.lifecycle === "active")) {
      setSelectedCharacterId(rows.find((row) => row.lifecycle === "active")!.id);
    }
  }
  useEffect(() => { void refresh(); void refreshRooms(); }, []);
  useEffect(() => {
    if (!selectedCharacterId) { setEntries([]); return; }
    let cancelled = false;
    setMemoryLoading(true);
    void listPersonalMemory(selectedCharacterId).then((rows) => {
      if (!cancelled) setEntries(rows);
    }).finally(() => { if (!cancelled) setMemoryLoading(false); });
    return () => { cancelled = true; };
  }, [selectedCharacterId]);

  async function refreshRooms() {
    const rows = await listRooms();
    setRooms(rows);
    if (!selectedRoomId || !rows.some((room) => room.id === selectedRoomId)) setSelectedRoomId(rows[0]?.id ?? "");
  }
  useEffect(() => {
    if (!selectedRoomId) { setRoomMembers([]); return; }
    void listRoomMembers(selectedRoomId).then(setRoomMembers);
  }, [selectedRoomId, rooms]);
  async function handleCreateRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setRoomError("");
    try {
      const room = await createRoom(roomName, roomDescription);
      setRoomName(""); setRoomDescription("");
      await refreshRooms(); setSelectedRoomId(room.id);
    } catch (cause) {
      setRoomError(cause instanceof Error ? cause.message : "Не удалось создать комнату.");
    }
  }
  async function handleAddRoomMember() {
    if (!selectedRoomId || !memberToAdd) return;
    setRoomError("");
    try {
      await addRoomMember(selectedRoomId, memberToAdd);
      setMemberToAdd("");
      setRoomMembers(await listRoomMembers(selectedRoomId));
    } catch (cause) {
      setRoomError(cause instanceof Error ? cause.message : "Не удалось добавить участника.");
    }
  }
  async function handleRemoveRoomMember(characterId: string) {
    await removeRoomMember(selectedRoomId, characterId);
    setRoomMembers(await listRoomMembers(selectedRoomId));
  }
  async function handleDeleteRoom(room: Room) {
    if (!window.confirm(`Удалить комнату «${room.name}»? Её участников тоже исключит из комнаты.`)) return;
    await deleteRoom(room.id);
    if (selectedRoomId === room.id) setSelectedRoomId("");
    await refreshRooms();
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationError = validateCharacterName(name);
    if (validationError) { setError(nameErrors[validationError]); return; }
    try {
      await createAiCharacter(name); setName(""); setError(""); await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? (nameErrors[cause.message] ?? cause.message) : "Не удалось создать персонажа.");
    }
  }
  async function handleStatusChange(character: Character, status: AiWorkStatus, expectedReturnAt?: string) {
    await setAiWorkStatus(character.id, status, status === "returning" && expectedReturnAt ? new Date(expectedReturnAt).toISOString() : undefined);
    await refresh();
  }
  function toDateTimeLocal(value?: string) {
    if (!value) return "";
    const date = new Date(value);
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }
  async function handleArchive(character: Character) {
    await setCharacterArchived(character.id, character.lifecycle === "active"); await refresh();
  }
  async function handleDelete(character: Character) {
    if (!window.confirm(`Удалить персонажа «${character.name}» вместе с его личной памятью?`)) return;
    await deleteCharacter(character.id);
    if (selectedCharacterId === character.id) setSelectedCharacterId("");
    await refresh();
  }
  async function handleAddMemory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMemoryError("");
    if (!ownerWasAsked) { setMemoryError("Сохранять запись от имени персонажа можно только по его явной просьбе."); return; }
    try {
      await addPersonalMemory({
        characterId: selectedCharacterId, content: draftContent, entryType: draftType,
        creationMethod: "owner-saved-on-request"
      });
      setDraftContent(""); setOwnerWasAsked(false);
      setEntries(await listPersonalMemory(selectedCharacterId));
    } catch (cause) {
      setMemoryError(cause instanceof Error ? cause.message : "Не удалось сохранить запись.");
    }
  }
  async function handleMemoryStatus(entry: MemoryEntry, status: MemoryEntryStatus) {
    await updateMemoryStatus(entry.id, status);
    setEntries(await listPersonalMemory(selectedCharacterId));
  }

  const visibleCharacters = characters.filter((character) =>
    showArchived ? character.lifecycle === "archived" : character.lifecycle === "active"
  );
  const selectedCharacter = characters.find((character) => character.id === selectedCharacterId);
  const filteredEntries = useMemo(() => entries.filter((entry) => {
    const queryMatch = entry.content.toLocaleLowerCase().includes(search.toLocaleLowerCase());
    return queryMatch && (statusFilter === "all" || entry.status === statusFilter) &&
      (typeFilter === "all" || entry.entryType === typeFilter);
  }), [entries, search, statusFilter, typeFilter]);

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand-mark">T</div><div className="brand-name">Tragedia</div>
      <nav className="side-nav" aria-label="Основная навигация">
        <button className={`nav-item ${section === "characters" ? "active" : ""}`} onClick={() => setSection("characters")}>Персонажи</button>
        <button className={`nav-item ${section === "rooms" ? "active" : ""}`} onClick={() => setSection("rooms")}>Комнаты</button>
        <button className={`nav-item ${section === "memory" ? "active" : ""}`} onClick={() => setSection("memory")}>Банк памяти</button>
        <button className="nav-item" disabled>Настройки</button>
      </nav>
      <div className="sidebar-footer">Локальное пространство</div>
    </aside>
    <main className="main-content">
      <header className="topbar">
        <div><div className="eyebrow">УПРАВЛЕНИЕ ПРОСТРАНСТВОМ</div><h1>{section === "characters" ? "Персонажи" : section === "memory" ? "Банк памяти" : "Комнаты"}</h1></div>
        <div className="owner-chip"><span className="status-dot" /> Ratatuy</div>
      </header>

      {section === "characters" ? <>
        <section className="create-panel">
          <div><h2>Новый персонаж</h2><p>Для создания ИИ-персонажа достаточно имени. Остальное он определит самостоятельно.</p></div>
          <form className="create-form" onSubmit={handleCreate}>
            <label className="sr-only" htmlFor="character-name">Имя персонажа</label>
            <input id="character-name" value={name} onChange={(event) => { setName(event.target.value); setError(""); }} placeholder="Имя персонажа" autoComplete="off" maxLength={60} />
            <button type="submit" className="primary-button">Создать</button>
          </form>
          {error && <p className="form-error" role="alert">{error}</p>}
        </section>
        <div className="section-heading"><div><h2>{showArchived ? "Архив" : "Все персонажи"}</h2><span className="muted">{visibleCharacters.length} в списке</span></div>
          <button className="text-button" onClick={() => setShowArchived((value) => !value)}>{showArchived ? "К активным" : "Открыть архив"}</button></div>
        {loading ? <div className="empty-state">Загрузка...</div> : visibleCharacters.length === 0 ?
          <div className="empty-state"><div className="empty-icon">◈</div><h3>{showArchived ? "Архив пуст" : "Здесь пока никого нет"}</h3><p>{showArchived ? "Архивированные персонажи появятся здесь." : "Создай первого персонажа — для начала ему нужно только имя."}</p></div> :
          <div className="character-list">{visibleCharacters.map((character) => <article className="character-card" key={character.id}>
            <div className="avatar">{character.name.slice(0, 1).toUpperCase()}</div><div className="character-info">
              <div className="character-title-row"><h3>{character.name}</h3><span className="kind-label">ИИ-ПЕРСОНАЖ</span></div>
              <div className="character-meta">ID: {character.id}</div>
              {character.lifecycle === "active" && <div className="work-status"><span className={`status-indicator ${character.workStatus ?? "working"}`} />
                <select aria-label={`Работоспособность ${character.name}`} value={character.workStatus ?? "working"} onChange={(event) => void handleStatusChange(character, event.target.value as AiWorkStatus)}>
                  {Object.entries(workStatusLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
                </select></div>}
              {character.lifecycle === "active" && character.workStatus === "returning" && <label className="return-time"><span>Ориентировочное возвращение</span>
                <input type="datetime-local" aria-label={`Ориентировочное возвращение ${character.name}`} value={toDateTimeLocal(character.expectedReturnAt)} onChange={(event) => void handleStatusChange(character, "returning", event.target.value || undefined)} /></label>}
            </div><div className="card-actions">
              <button className="quiet-button" onClick={() => void handleArchive(character)}>{character.lifecycle === "archived" ? "Восстановить" : "В архив"}</button>
              <button className="danger-button" onClick={() => void handleDelete(character)}>Удалить</button>
              <button className="quiet-button" onClick={() => { setSelectedCharacterId(character.id); setSection("memory"); }}>Память</button>
            </div>
          </article>)}</div>}
      </> : section === "memory" ? <>
        <section className="memory-intro"><div><h2>Личная память персонажей</h2><p>Записи принадлежат персонажам. Владелец может сохранить запись от их имени только по их явной просьбе.</p></div>
          <div className="memory-count"><strong>{entries.length}</strong><span>записей у выбранного персонажа</span></div></section>
        <section className="memory-toolbar">
          <label className="field-label">Персонаж<select value={selectedCharacterId} onChange={(event) => setSelectedCharacterId(event.target.value)}>
            <option value="">Выберите персонажа</option>{characters.filter((character) => character.lifecycle === "active").map((character) => <option key={character.id} value={character.id}>{character.name}</option>)}
          </select></label>
          <label className="field-label">Поиск<input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Найти в памяти..." /></label>
          <label className="field-label">Тип<select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}><option value="all">Все типы</option>{Object.entries(typeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label className="field-label">Статус<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">Все статусы</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        </section>
        {selectedCharacter ? <section className="memory-owner-line"><div className="avatar">{selectedCharacter.name.slice(0, 1).toUpperCase()}</div><div><strong>{selectedCharacter.name}</strong><span>Личная память · {filteredEntries.length} из {entries.length} записей</span></div></section> :
          <div className="empty-state"><h3>Выбери персонажа</h3><p>Личная память каждого персонажа хранится отдельно.</p></div>}
        {selectedCharacter && <form className="memory-add-panel" onSubmit={handleAddMemory}>
          <div><h3>Сохранить запись по просьбе персонажа</h3><p>Это действие фиксирует, что персонаж сам попросил сохранить именно эту запись.</p></div>
          <textarea value={draftContent} onChange={(event) => setDraftContent(event.target.value)} placeholder="Точный текст записи..." rows={3} required />
          <div className="memory-add-row"><label className="field-label">Тип записи<select value={draftType} onChange={(event) => setDraftType(event.target.value as MemoryEntryType)}>{Object.entries(typeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label className="consent-check"><input type="checkbox" checked={ownerWasAsked} onChange={(event) => setOwnerWasAsked(event.target.checked)} /> Персонаж явно попросил меня сохранить эту запись</label>
            <button className="primary-button" type="submit" disabled={!selectedCharacter || !draftContent.trim() || !ownerWasAsked}>Сохранить</button></div>
          {memoryError && <p className="form-error" role="alert">{memoryError}</p>}
        </form>}
        {selectedCharacter && (memoryLoading ? <div className="empty-state">Загрузка памяти...</div> : filteredEntries.length === 0 ?
          <div className="empty-state"><div className="empty-icon">◈</div><h3>Записей не найдено</h3><p>{entries.length ? "Измени фильтры поиска." : "У этого персонажа пока нет сохранённых записей."}</p></div> :
          <div className="memory-list">{filteredEntries.map((entry) => <article className="memory-card" key={entry.id}>
            <div className="memory-card-top"><div className="memory-tags"><span>{typeLabels[entry.entryType]}</span><span>{statusLabels[entry.status]}</span><span>{entry.creationMethod === "character-authored" ? "Создано персонажем" : "Сохранено по просьбе персонажа"}</span></div>
              <select aria-label={`Статус записи ${entry.id}`} value={entry.status} onChange={(event) => void handleMemoryStatus(entry, event.target.value as MemoryEntryStatus)}>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
            <p>{entry.content}</p><div className="memory-card-footer">Создано: {new Date(entry.createdAt).toLocaleString()} · Автор: {selectedCharacter.name}{entry.sourceMessageId ? ` · Источник: ${entry.sourceMessageId}` : ""}</div>
          </article>)}</div>)}
      </> : <>
        <section className="memory-intro">
          <div><h2>Комнаты общения</h2><p>Создавай комнаты, добавляй персонажей и веди переписку. Ответы внешних ИИ пока добавляются вручную.</p></div>
          <div className="memory-count"><strong>{rooms.length}</strong><span>комнат</span></div>
        </section>
        <form className="room-create-panel" onSubmit={handleCreateRoom}>
          <label className="field-label">Название комнаты<input value={roomName} onChange={(event) => setRoomName(event.target.value)} placeholder="Например, Общая" maxLength={80} required /></label>
          <label className="field-label">Описание (необязательно)<input value={roomDescription} onChange={(event) => setRoomDescription(event.target.value)} placeholder="О чём эта комната?" /></label>
          <button className="primary-button" type="submit">Создать комнату</button>
        </form>
        {roomError && <p className="form-error" role="alert">{roomError}</p>}
        <div className="rooms-layout">
          <section className="rooms-list">
            <h2>Список комнат</h2>
            {rooms.length === 0 ? <div className="empty-state"><h3>Комнат пока нет</h3><p>Создай первую комнату, чтобы собрать персонажей в одном пространстве.</p></div> :
              rooms.map((room) => <button key={room.id} className={`room-select-card ${selectedRoomId === room.id ? "selected" : ""}`} onClick={() => { setSelectedRoomId(room.id); setRoomError(""); }}>
                <strong>{room.name}</strong><span>{room.description || "Без описания"}</span><small>{selectedRoomId === room.id ? roomMembers.length : "—"} участников</small>
              </button>)}
          </section>
          <section className="room-detail">
            {rooms.find((room) => room.id === selectedRoomId) ? <>
              <div className="room-detail-heading"><div><h2>{rooms.find((room) => room.id === selectedRoomId)!.name}</h2><p>{rooms.find((room) => room.id === selectedRoomId)!.description || "Описание не задано"}</p></div>
                <button className="danger-button" onClick={() => void handleDeleteRoom(rooms.find((room) => room.id === selectedRoomId)!)}>Удалить комнату</button></div>
              <h3>Участники</h3>
              {roomMembers.length === 0 ? <p className="muted">В комнате пока нет участников.</p> :
                <div className="room-member-list">{roomMembers.map((membership) => {
                  const member = characters.find((character) => character.id === membership.characterId);
                  return <div className="room-member" key={membership.id}><div className="avatar">{member?.name.slice(0, 1).toUpperCase() ?? "?"}</div><strong>{member?.name ?? "Удалённый персонаж"}</strong><button className="danger-button" onClick={() => void handleRemoveRoomMember(membership.characterId)}>Убрать</button></div>;
                })}</div>}
              <div className="room-add-member"><label className="field-label">Добавить персонажа<select value={memberToAdd} onChange={(event) => setMemberToAdd(event.target.value)}><option value="">Выбери персонажа</option>{characters.filter((character) => character.lifecycle === "active" && !roomMembers.some((item) => item.characterId === character.id)).map((character) => <option key={character.id} value={character.id}>{character.name}</option>)}</select></label><button className="primary-button" type="button" disabled={!memberToAdd} onClick={() => void handleAddRoomMember()}>Добавить</button></div>
              <RoomChat roomId={selectedRoomId} characters={characters} members={roomMembers} />
            </> : <div className="empty-state"><h3>Выбери комнату</h3><p>Здесь появится её состав и настройки участников.</p></div>}
          </section>
        </div>
      </>}
    </main>
  </div>;
}
