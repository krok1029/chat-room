# Realtime Chat MVP Spec

## 1. Product Summary

Build a lightweight realtime chat app that lets small groups join a room and start chatting immediately without a complex signup flow.

## 2. Goal

Help 2 to 20 users enter the same room and exchange text messages in realtime within 30 seconds.

## 3. Target Users

- Friends who want a temporary chat room
- Study groups
- Small communities
- Event participants who need quick coordination

## 4. Core Value Proposition

- No app install required
- No full account registration required
- Create or join a room quickly
- Realtime conversation with a simple interface

## 5. MVP Scope

### In Scope

- Enter a display name before joining
- Create a room
- Join an existing room by room code or room link
- Send and receive text messages in realtime
- Display message sender name and timestamp
- Show who joined or left the room
- Show current online participant count
- Basic responsive layout for desktop and mobile

### Out of Scope

- Image upload
- File sharing
- Voice or video chat
- Push notifications
- Read receipts
- Message editing or deletion
- Friend system
- Complex moderation tools
- End-to-end encryption
- Message search

## 6. Primary User Stories

1. As a user, I can enter a display name and join a chat room quickly.
2. As a user, I can create a new room and share it with others.
3. As a user, I can send a text message and see it appear immediately.
4. As a user, I can see messages from other participants in realtime.
5. As a user, I can know who is currently in the room.
6. As a user, I can tell when someone joins or leaves the room.

## 7. Functional Requirements

### Room Access

- The system must allow a user to create a room.
- The system must generate a room identifier that can be shared.
- The system must allow a user to join a room with a valid identifier.
- The system must require a display name before entering a room.

### Messaging

- The system must allow users in the same room to send text messages.
- The system must broadcast new messages to all connected users in the room in realtime.
- The system must store sender name, message body, timestamp, and room identifier for each message.
- The system must render messages in chronological order.

### Presence

- The system must show how many users are currently connected in a room.
- The system must display a system message when a user joins or leaves.

### Basic Validation

- The system must reject empty messages.
- The system must enforce a message length limit.
- The system must reject joining a room that does not exist.
- The system must reject an empty display name.

## 8. Non-Functional Requirements

- The interface should allow a new user to send a first message within 30 seconds.
- The app should feel realtime under normal network conditions.
- The app should work on current desktop and mobile browsers.
- The UI should remain usable on small screens.
- The implementation should be simple enough for a side project MVP.

## 9. Suggested Screens

### Home / Entry

- Enter display name
- Create room button
- Join existing room input

### Chat Room

- Room name or room code
- Participant count
- Message list
- System join/leave events
- Text input
- Send button

## 10. Key UX Principles

- Fast entry with minimal friction
- Clear focus on conversation
- Obvious room state and participant presence
- Mobile-friendly input and message layout
- Immediate feedback after sending a message

## 11. Open Questions

- Should messages persist after everyone leaves, or should rooms be temporary?
- Should rooms be public or only accessible by direct link / code?
- Should a user be able to reuse the same display name as another participant?
- Do we want anonymous use only, or optional login later?
- Should "typing" status be part of v1.1 or skipped entirely?

## 12. Recommended MVP Decisions

- Use anonymous display names only with no login
- Support private room access through room code or room link
- Start with text-only messaging
- Keep rooms small and temporary
- Persist messages only while the room is active

## 13. Success Metrics

- A user can create or join a room in under 30 seconds
- Messages appear to all room participants immediately
- Users understand how many people are online in the room
- The app is usable on both desktop and mobile without layout issues

## 14. Next Step

After this spec is accepted, define:

1. Tech stack
2. Data model
3. Realtime architecture
4. UI wireframe
5. Implementation milestones

## 15. Finalized MVP Decisions

- Rooms are temporary and can expire after inactivity
- Users do not need to sign in
- Messages are stored only during the room lifetime
- Users join through room code or share link
