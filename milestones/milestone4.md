# Milestone 4

This document should be completed and submitted during **Unit 8** of this course. You **must** check off all completed tasks in this document in order to receive credit for your work.

## Checklist

This unit, be sure to complete all tasks listed below. To complete a task, place an `x` between the brackets.

- [ ] Update the completion percentage of each GitHub Milestone. The milestone for this unit (Milestone 4 - Unit 8) should be 100% completed when you submit for full points.
- [x] In `readme.md`, check off the features you have completed in this unit by adding a ✅ emoji in front of the feature's name.
  - [ ] Under each feature you have completed, include a GIF showing feature functionality.
- [x] In this document, complete all five questions in the **Reflection** section below.

## Reflection

### 1. What went well during this unit?

We turned the pet's home into the center of the game. Following Borys's Pocket Pal build plan, the home is now a pixel-art house with a living room & kitchen, a bedroom, and a bathroom, and every piece of furniture changes the pet's stats when you click it. We added a fourth stat, hygiene, that the bathroom fills. We also added GitHub login using what we learned in the Unit 8 lab, so each user now has their own pet and only the owner can take care of it. Finally, we moved our database to Render Postgres, added a `.env.example` so every teammate can run the app locally, and set up our GitHub Milestones and issues so we can track progress.

### 2. What were some challenges your group faced in this unit?

Our first room design felt abstract: the furniture was only decoration, there were two different versions of the room (a classic room and a Phaser "game room"), and the clothes floated next to the pet instead of on it. We went through a few versions before landing on one consistent pixel-art style. We also had to decide between Borys's Godot plan and our React + Express + Postgres stack. Since the course requires the full stack, we kept React and reused his room and stat design instead. Other challenges were rebuilding our GitHub Milestones and issues, which we could not find in the repo, database changes that required a reset, and a local port conflict that broke the GitHub login redirect.

### Did you finish all of your tasks in your sprint plan for this week? If you did not finish all of the planned tasks, how would you prioritize the remaining tasks on your list?

We finished our main tasks: the house rooms, the hygiene stat, GitHub login, and the Render database. The tasks left are recording a GIF for each feature and deploying to Render. We will record the GIFs first because they are needed for grading, then deploy to Render in Unit 9, including a second GitHub OAuth App for the live site. Nice-to-haves, like a pixel-art farm scene for the Go Out page, come last and only if there is time.

### Which features and user stories would you consider “at risk”? How will you change your plan if those items remain “at risk”?

The Render deployment is the biggest risk because login needs extra setup in production (secure cookies, a production OAuth App, and the right callback URL). Render's free Postgres database also expires after 30 days, which could be close to Demo Day. If deployment is still at risk, we will deploy early in Unit 9 and test login on the live site right away. If the database is close to expiring, we will move to a new free database before Demo Day. To avoid scope creep, we will not add new features such as mini games or new rooms until the deployed app works.

### 5. What additional support will you need in upcoming units as you continue to work on your final project?

We would like help checking our Render deployment, especially sessions and GitHub OAuth in production, and feedback from our TA on whether our scope is right for Demo Day. Tips on recording clean GIFs for the README would also help.
