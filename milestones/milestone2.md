# Milestone 2

This document should be completed and submitted during **Unit 6** of this course. You **must** check off all completed tasks in this document in order to receive credit for your work.

## Checklist

This unit, be sure to complete all tasks listed below. To complete a task, place an `x` between the brackets.

- [x] In `planning/wireframes.md`: add wireframes for at least three pages in your web app.
  - [x] Include a list of pages in your app
- [x] In `planning/entity_relationship_diagram.md`: add the entity relationship diagram you developed for your database.
  - [x] Your entity relationship diagram should include the tables in your database.
- [x] Prepare your three-minute pitch presentation, to be presented during Unit 7 (the next unit).
  - [x] You do **not** need to submit any materials in advance of your pitch.
- [x] In this document, complete all three questions in the **Reflection** section below

## Reflection

### 1. What went well during this unit?

Creating the wireframes helped our group agree on how the main pages of PocketPal should look and how users move between them, from the Pet Home page to Go Out, the Shop, and the Wardrobe. Designing the entity relationship diagram also made our game loop more concrete, since we could see how pets, items, activities, and journal entries connect and how coins and stats change with each action.

### 2. What were some challenges your group faced in this unit?

Because we switched our project idea from a travel planner to a virtual pet app, we had to redo our planning quickly. It was challenging to design a database schema that supports the game economy, such as coins, energy, and inventory quantities, without making it too complex. We also had to decide how real weather should affect activities and how to store those rules in the database.

### 3. What additional support will you need in upcoming units as you continue to work on your final project?

We will need support with updating several tables at once when a pet does an action (for example, changing coins, adding an item to the inventory, and writing a journal entry), and with making sure the data stays valid when a request fails. We would also appreciate guidance on Spotify OAuth, calling the Open-Meteo API from Express, and setting up the one-to-one relationship and the join table in PostgreSQL.
