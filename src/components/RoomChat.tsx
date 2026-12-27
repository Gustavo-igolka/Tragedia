import {useEffect,useState,type FormEvent} from "react";
import {importCharacterMessage,listRoomMessages,sendOwnerMessage} from "../application/messages";
import type {Character} from "../domain/character";
import type {RoomMessage} from "../domain/message";
import type {RoomMembership} from "../domain/room";
interface Props {roomId:string;characters:Character[];members:RoomMembership[];}
export default function RoomChat({roomId,characters,members}:Props) {
 const [messages,setMessages]=useState<RoomMessage[]>([]);
 const [draft,setDraft]=useState(""); const [reply,setReply]=useState(""); const [authorId,setAuthorId]=useState("");
 const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
 const authors=members.map(m=>characters.find(c=>c.id===m.characterId)).filter((c):c is Character=>Boolean(c&&c.kind==="AI"));
 async function refresh(){setMessages(await listRoomMessages(roomId));}
 useEffect(()=>{let cancelled=false;void listRoomMessages(roomId).then(rows=>{if(!cancelled)setMessages(rows);});return()=>{cancelled=true;};},[roomId]);
 async function send(event:FormEvent<HTMLFormElement>){event.preventDefault();setError("");setBusy(true);try{await sendOwnerMessage(roomId,draft);setDraft("");await refresh();}catch(e){setError(e instanceof Error?e.message:"Не удалось отправить сообщение.");}finally{setBusy(false);}}
 async function addReply(event:FormEvent<HTMLFormElement>){event.preventDefault();setError("");setBusy(true);try{await importCharacterMessage(roomId,authorId,reply);setReply("");await refresh();}catch(e){setError(e instanceof Error?e.message:"Не удалось добавить ответ.");}finally{setBusy(false);}}
 return <section className="room-chat">
  <div className="room-chat-heading"><div><h3>Переписка</h3><p>История комнаты хранится на этом устройстве.</p></div><span>{messages.length} сообщений</span></div>
  <div className="message-list" aria-live="polite">{messages.length===0?<div className="message-empty">Сообщений пока нет. Начни разговор.</div>:messages.map(m=><article className={`message-bubble ${m.authorType==="owner"?"owner-message":"character-message"}`} key={m.id}>
   <div className="message-meta"><strong>{m.authorDeleted?"Удалённый персонаж":m.authorDisplaySnapshot}</strong><time>{new Date(m.createdAt).toLocaleString()}</time></div><p>{m.content}</p>{m.source==="manual-import"&&<small>Вставлено из внешнего чата</small>}
  </article>)}</div>
  <form className="message-compose" onSubmit={send}><label className="field-label">Ваше сообщение<textarea value={draft} onChange={e=>setDraft(e.target.value)} rows={3} placeholder="Написать в комнату..." required /></label><button className="primary-button" type="submit" disabled={!draft.trim()||busy}>Отправить</button></form>
  <form className="message-import" onSubmit={addReply}><div><h4>Добавить ответ персонажа</h4><p>Скопируй ответ из внешнего ИИ-чата и вставь сюда. Автоматического подключения нет.</p></div>
   <label className="field-label">Автор ответа<select value={authorId} onChange={e=>setAuthorId(e.target.value)} required><option value="">Выбери персонажа</option>{authors.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
   <label className="field-label">Текст ответа<textarea value={reply} onChange={e=>setReply(e.target.value)} rows={4} placeholder="Вставь полный ответ..." required /></label>
   <button className="quiet-button" type="submit" disabled={!authorId||!reply.trim()||busy}>Добавить ответ</button>
  </form>{error&&<p className="form-error" role="alert">{error}</p>}
 </section>;
}
