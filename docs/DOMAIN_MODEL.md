# Доменная модель Tragedia

**Статус:** предварительная модель для обсуждения и последующей реализации. Названия сущностей и полей могут уточняться.

## 1. Сущности

### User
Владелец и администратор пространства Tragedia.

Предварительные поля: `id`, `display_name`, `created_at`.

### Character
Постоянный участник системы — ИИ-персонаж или пользовательский персонаж.

Поля: `id`, `name`, `kind` (ai / human), `description`, `persona_instructions`, `created_at`, `updated_at`, `status`.

Внешний провайдер не является типом персонажа: один Character может использовать разные ExternalSession.

### Room
Изолированное пространство общения.

Поля: `id`, `name`, `description`, `system_prompt`, `settings`, `created_by`, `created_at`, `updated_at`, `archived_at`.

Изменение `system_prompt`, настроек и состава комнаты разрешено только пользователю.

### RoomMembership
Связь персонажа с комнатой.

Поля: `id`, `room_id`, `character_id`, `role`, `permissions`, `joined_at`, `left_at`.

Не следует смешивать членство в комнате с внешней сессией.

### Message
Сообщение или системное событие в комнате.

Поля: `id`, `room_id`, `author_character_id`, `kind`, `body`, `visibility`, `created_at`, `reply_to_message_id`, `metadata`, `source_external_session_id`.

Возможные виды: обычное сообщение, системное событие, результат команды, импортированное сообщение. Видимость должна поддерживать как минимум общедоступное сообщение, сообщение для выбранных участников и личную запись.

### MemoryEntry
Запись долговременной памяти.

Поля: `id`, `scope_type`, `scope_id`, `owner_character_id`, `content`, `entry_type`, `status`, `confidence`, `source_message_id`, `created_by_character_id`, `created_at`, `updated_at`, `valid_from`, `valid_until`, `supersedes_id`.

Предварительные типы: факт, предложение, предположение, решение, инструкция, событие.  
Предварительные статусы: предложено, подтверждено, актуально, устарело, отменено, отклонено.

Статусы и типы требуют уточнения до реализации. Субъективное мнение персонажа о другом персонаже лучше хранить отдельно как RelationNote либо как строго типизированную запись памяти.

### RelationNote
Субъективное представление одного персонажа о другом.

Поля: `id`, `observer_character_id`, `subject_character_id`, `content`, `sentiment`, `confidence`, `status`, `source_message_id`, `created_at`, `updated_at`.

RelationNote не является объективной характеристикой subject-персонажа и не должна автоматически становиться общей памятью.

### ExternalProvider
Описание внешнего сервиса/провайдера.

Поля: `id`, `name`, `provider_type`, `capabilities`, `created_at`.

Сущность не должна содержать секретные токены в открытом виде.

### ExternalSession
Конкретный внешний чат, связанный с персонажем и комнатой.

Поля: `id`, `provider_id`, `character_id`, `room_id`, `label`, `external_reference`, `status`, `created_at`, `last_activity_at`.

Один персонаж может иметь несколько сессий. Создание новой сессии должно быть явным действием или подтверждённым обнаружением, а не следствием простого переключения вкладки.

### ContextCheckpoint
Последнее подтверждённое событие, доставленное получателю.

Поля: `id`, `room_id`, `character_id`, `external_session_id`, `last_delivered_event_id`, `updated_at`, `delivery_confirmation`.

Для одной комбинации room/character/session должна существовать одна актуальная checkpoint-запись. Само копирование пакета не продвигает checkpoint.

### ContextPackage
Сформированный пакет передачи контекста.

Поля: `id`, `room_id`, `character_id`, `external_session_id`, `package_type` (initial / incremental / recovery), `included_event_ids`, `content_snapshot`, `status`, `created_at`, `copied_at`, `delivery_confirmed_at`.

Снимок пакета сохраняет, что именно было подготовлено к отправке. Он не должен автоматически считаться доставленным.

### CommandInvocation
Запрос персонажа к приложению.

Поля: `id`, `room_id`, `message_id`, `issuer_character_id`, `command_name`, `arguments`, `status`, `result`, `rejection_reason`, `created_at`, `processed_at`.

Статусы: received, validated, awaiting_approval, executed, rejected, failed.

## 2. Связи

- User управляет множеством Character и Room.
- Room содержит множество RoomMembership и Message.
- Character может состоять во многих Room через RoomMembership.
- Character владеет личными MemoryEntry.
- Character может иметь множество RelationNote как наблюдатель и как объект наблюдения.
- ExternalSession принадлежит одному Character, одной Room и одному ExternalProvider.
- ContextCheckpoint относится к одной связке Room + Character + ExternalSession.
- ContextPackage относится к одной связке Room + Character + ExternalSession.
- Message может быть источником MemoryEntry, RelationNote и CommandInvocation.

## 3. Инварианты

1. `Character.id` не зависит от провайдера или внешнего чата.
2. Внешняя сессия не может получать данные комнаты, к которой не привязана.
3. Персонаж не получает сообщения, для которых у него нет доступа.
4. Приватность применяется до сборки ContextPackage, а не только в интерфейсе.
5. Checkpoint продвигается только после явного подтверждения доставки.
6. Пакет сохраняет список включённых событий и версию контекста.
7. Команда всегда связана с исходным сообщением и автором.
8. Отклонённая или невалидная команда не меняет доменное состояние.
9. Субъективная RelationNote не превращается в общий факт.
10. Изменение и удаление памяти должны оставлять понятный след происхождения/истории.

## 4. Открытые вопросы

- Должны ли сообщения быть редактируемыми или исправление всегда создаёт новое событие?
- Нужны ли вложения в первой версии?
- Какие уровни приватности необходимы для MVP?
- Кто подтверждает MemoryEntry: только пользователь или политика комнаты может разрешать автоматическое сохранение отдельных типов?
- Как именно версионировать system prompt и ContextPackage?
- Нужны ли несколько пользовательских аккаунтов или первая версия рассчитана на одного владельца?
