# Auto Press Golf Scorer

## Current State
New project, no existing app.

## Requested Changes (Diff)

### Add
- Golf scoring app replicating the provided HTML exactly
- Match standing display with net score (0=1 rule)
- Score row showing game nodes (A/B slots alternating)
- Team A Win, Team B Win, Halved (Draw) buttons
- Auto Press logic: new game added on 2nd, 4th, 6th consecutive win
- Round History table: Hole, Win, Pattern, Net columns
- Undo, Save Image (screenshot), Reset buttons
- Screenshot/save functionality using html2canvas

### Modify
N/A

### Remove
N/A

## Implementation Plan
- Pure frontend React app (no backend calls needed)
- Replicate all game logic: streak tracking, auto press, net score calculation
- Use html2canvas for screenshot feature
- Dark theme matching original: bg #0f172a, panel #1e293b
- State managed with useState/useReducer in React
