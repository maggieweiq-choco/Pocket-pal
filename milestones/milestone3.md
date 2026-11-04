# Milestone 3

This document should be completed and submitted during **Unit 7** of this course. You **must** check off all completed tasks in this document in order to receive credit for your work.

## Checklist

This unit, be sure to complete all tasks listed below. To complete a task, place an `x` between the brackets.

You will need to reference the GitHub Project Management guide in the course portal for more information about how to complete each of these steps.

- [x] In your repo, create a project board.
  - *Please be sure to share your project board with the grading team's GitHub **codepathreview**. This is separate from your repository's sharing settings.*
- [x] In your repo, create at least 5 issues from the features on your feature list.
  - List the title of each issue you created:
    1. Adopt, rename, and release a pet
    2. Pet status dashboard with stat decay and mood
    3. Go Out activities: farm, fish, and work
    4. Real local weather from Open-Meteo
    5. Café with custom menu items
    6. Shop with filter/sort and wardrobe equip
    7. Inventory: use, sell, and gift items
    8. Pet Gallery with cheers
    9. Activity journal
    10. Input validation and confirmation modals
    11. Connect Spotify account for mood music
- [x] In your repo, update the status of issues in your project board.
- [x] In your repo, create a GitHub Milestone for each final project unit, corresponding to each of the 5 milestones in your `milestones/` directory.
  - List the name of each milestone you created:
    1. Milestone 1 - Unit 5
    2. Milestone 2 - Unit 6
    3. Milestone 3 - Unit 7
    4. Milestone 4 - Unit 8
    5. Milestone 5 - Unit 9
  - [x] Set the completion percentage of each milestone. The GitHub Milestone for this unit (Milestone 3 - Unit 7) should be 100% completed when you submit for full points.
- [x] In `readme.md`, check off the features you have completed in this unit by adding a ✅ emoji in front of the feature's name.
  - [x] Under each feature you have completed, include a GIF showing feature functionality.
- [x] In this documents, complete all five questions in the **Reflection** section below.

## Reflection

### 1. What went well during this unit?

Pitch week went smoothly. Feedback from classmates confirmed that the core loop (go out, earn coins, spend them at the café and shop) is easy to understand, and the real-weather twist got the most interest. On the development side we built the full-stack base: a React + Vite client, an Express API, and a PostgreSQL schema that matches our ERD. Most baseline and custom features already work end to end, including adopting pets, activities, the café, the shop and wardrobe, gifting, cheering, and the journal. Breaking the feature list into GitHub issues made it clear who owned what.

### 2. What were some challenges your group faced in this unit?

Coordinating three people on one codebase was the biggest challenge, especially agreeing on API route names and the shape of JSON responses before the client and server were written. Designing the game economy also took several tries. We had to balance energy costs, coin rewards, and item prices so the pet can't get stuck with no energy and no coins. The Open-Meteo API sometimes times out, so we added caching and a "sunny" fallback so the app still works.

### 3. Did you finish all of your tasks in your sprint plan for this week? If you did not finish all of the planned tasks, how would you prioritize the remaining tasks on your list?

We finished almost everything in this week's sprint. The one task we didn't finish is letting users connect their own Spotify account. For now the app plays a mood-matched Spotify playlist through an embedded player, and "listen together" gives the pet a happiness boost. Our priorities for the remaining work are: (1) deploy to Render and make sure the database reset works there, (2) record GIFs and fix bugs we find while testing, (3) connect a Spotify account through OAuth if there is time.

### 4. Which features and user stories would you consider “at risk”? How will you change your plan if those items remain “at risk”?

Spotify account login is the most at risk. OAuth needs a registered app, redirect URLs for local and deployed environments, and token refresh logic. If it is still at risk next unit, we will keep the embedded mood playlist, which needs no login, and drop the account connection. Deployment on Render is a smaller risk because the free PostgreSQL database and web service have to be set up correctly. We plan to deploy early in Unit 8 so we have time to fix problems.

### 5. What additional support will you need in upcoming units as you continue to work on your final project?

We would like guidance on adding Spotify OAuth to an Express app (where to store tokens and how to handle redirects on Render), and a quick review of our Render deployment setup. Feedback on our database schema, especially the pet_items join table and the journal entries, would also help before we add more features.
