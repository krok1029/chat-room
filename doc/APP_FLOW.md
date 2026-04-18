# Realtime Chat App Flow

## 1. Purpose

This document defines the core user flow for the realtime chat MVP so UI, routing, and backend behavior stay aligned.

## 2. Product Assumptions

- Rooms are temporary
- Users do not sign in
- Users join with a display name
- Users enter through room code or share link
- Messages exist only while the room is active

## 3. Main User Flow

### Flow A: Create Room

1. User opens the home page.
2. User enters a display name.
3. User clicks `Create Room`.
4. System creates a new temporary room and generates a room code.
5. System redirects the user to the room page.
6. User sees the empty chat room and can start sending messages.
7. User can copy the room link or room code to share with others.

### Flow B: Join Room by Code

1. User opens the home page.
2. User enters a display name.
3. User enters a room code.
4. User clicks `Join Room`.
5. System validates the room code.
6. If the room exists and is active, system redirects the user to the room page.
7. User sees existing messages for the active room and can start chatting.

### Flow C: Join Room by Share Link

1. User opens a room link.
2. If no display name is stored locally, system asks for a display name first.
3. User submits the display name.
4. System validates the room.
5. If valid, system enters the room and subscribes to realtime updates.

### Flow D: Send Message

1. User types a message in the input field.
2. User clicks `Send` or presses Enter.
3. System validates the message.
4. System stores the message through Prisma.
5. System updates the room's `last_activity_at`.
6. The current client refreshes the room message list.
7. All users in the room receive the new message in realtime after subscription wiring is added.
8. The message list updates and scrolls to the newest message when appropriate.

### Flow E: Leave Room

1. User closes the tab, refreshes, or navigates away.
2. System updates presence state.
3. Remaining users see updated online count.
4. Optional: system emits a leave event into the chat timeline.

### Flow F: Room Expiration

1. A room becomes inactive long enough to expire.
2. A user tries to join or refresh the expired room.
3. System rejects entry and shows that the room is no longer active.
4. User is prompted to create a new room or return home.

## 4. Screen-Level Flow

## Home Page

### Purpose

Entry point for room creation and room join.

### Inputs

- Display name
- Room code

### Primary Actions

- `Create Room`
- `Join Room`

### Validation Rules

- Display name is required
- Display name must be within length limit
- Room code is required only for join flow

### Exit Paths

- Successful create room -> room page
- Successful join room -> room page
- Invalid input -> inline error state

## Room Page

### Purpose

Primary chatting experience.

### Visible Elements

- Room code
- Copy invite link action
- Online participant count
- Message list
- Composer input
- Send button

### Entry Conditions

- Room must exist
- Room must be active
- User must have a display name

### Exit Paths

- Leave page manually
- Room expires
- Connection error

## Expired / Invalid Room State

### Purpose

Handle bad room codes or expired rooms without confusion.

### Visible Elements

- Clear error message
- Return home action
- Optional create new room action

## 5. Routing Recommendation

- `/` -> home page
- `/room/[code]` -> chat room page

Optional:

- `/room/[code]/expired` is not necessary at MVP stage

## 6. Local State and Persistence

### Persist Locally

- `display_name`

### Do Not Persist Locally Yet

- message draft across devices
- room membership history
- user profile data

## 7. Realtime Behavior

### On Room Entry

1. Load recent room messages
2. Subscribe to new messages
3. Subscribe to presence updates
4. Render current online count

### On New Message

1. Validate before submit
2. Insert into backend
3. Refresh the current room message list after successful submit
4. Receive realtime update after Supabase Realtime wiring is added
5. Render in message list

### On Presence Change

1. Update online count
2. Optionally show join / leave system events

## 8. Error Flow

### Invalid Room Code

- Show room not found message
- Offer return home

### Expired Room

- Show room expired message
- Offer create new room

### Network Failure

- Show connection issue state
- Keep retry path simple

### Message Send Failure

- Show send failure feedback
- Allow retry

## 9. MVP UX Decisions

- User should not be forced through multiple setup steps before entering a room
- Entering a room should take one screen only
- Message composer stays fixed and easy to access on mobile
- System feedback should be simple and obvious
- Empty room state should encourage sharing the room link

## 10. Open UX Questions

- Should the creator be able to set a room name, or should code-only rooms be enough?
- Should join / leave events always appear in the message list, or only update participant count?
- Should an expired room show old messages briefly, or be fully unavailable?
- Should direct room-link entry without a stored display name redirect to home, show an inline name prompt, or open a modal?

## 11. Recommended Decisions

- Keep room creation one-click after display name entry
- Make room name optional or skip it entirely in MVP
- Show online count always
- Show join / leave as lightweight system messages only if they do not clutter the timeline
- Treat expired rooms as unavailable

## 12. Implementation Order Supported by This Flow

1. Build home page
2. Build create / join actions
3. Build room route
4. Build room validation
5. Build message list and composer
6. Add realtime updates
7. Add presence
8. Add expired room handling
