# TravelNest

CodePath WEB103 Final Project

Designed and developed by: Ziqi Wei, Rashidun Rithy, Borys Solorzano, Harshika Agrawal

🔗 Link to deployed app:

## About

### Description and Purpose

TravelNest is a full-stack travel planning application that helps users
organize trips, discover destinations, and plan activities in one place.
Users can create trips, add destinations, build an itinerary, and track
their estimated travel expenses.

TravelNest also uses AI to take the busywork out of planning. Users can paste
the travel ideas they have saved from social media, notes, and group chats,
and TravelNest turns them into an organized itinerary. Friends can share their
preferences to get a plan that works for everyone, and travelers can quickly
adjust their plans when something changes during the trip.

The purpose of TravelNest is to make travel planning easier by keeping
important trip details organized and easy to access, and to help solo
travelers and groups turn scattered ideas into realistic plans.


### Inspiration

Our inspiration comes from an interest in traveling, exploring new places,
and trying different foods. Planning a trip often involves keeping track
of information across several websites, notes, and messages.
We wanted to build one place where travelers can plan destinations,
activities, and budgets together.

We also noticed that most travel inspiration ends up scattered across saved
posts and screenshots that never become a real plan, and that group trips
often stall because everyone wants something different. We wanted to use AI
to turn saved ideas into itineraries and help groups reach a plan everyone is
happy with.


## Tech Stack

Frontend: React, Vite, React Router, HTML, and CSS

Backend: Node.js, Express, and PostgreSQL

AI: Claude API (called from the Express backend)

## Features

### Create and Manage Trips

Users can create a trip with a name, description, start date, end date, and budget. They can also view, edit, and delete their trips.

[gif goes here]

### Browse and Save Destinations

Users can browse destinations and add them to their trips. A trip can include multiple destinations, and a destination can appear in multiple trips.

[gif goes here]

### Trip Details Page

Users can open a dedicated page for each trip using a unique URL. This page displays the trip’s dates, destinations, activities, and budget.

[gif goes here]

### Activity Itinerary

Users can add activities to a trip with a destination, date, time, estimated cost, and notes. They can edit or delete activities as their plans change.

[gif goes here]

### Budget Overview

Users can view the total estimated cost of their planned activities and compare it with their trip budget. The overview updates when activity costs change.

[gif goes here]

### Filter and Sort Destinations

Users can filter destinations by country or category, such as beach, city, or nature, and sort destinations alphabetically.

[gif goes here]

### Mark Activities as Completed

Users can mark an activity as complete or incomplete directly on the trip page without navigating to another page.

[gif goes here]

### Delete Confirmation Modal

A confirmation modal appears before a user deletes a trip or activity to help prevent accidental deletion.

[gif goes here]

### AI Import: Saves to Trip

Users can paste travel ideas they have collected from social media posts, notes, or group chats. AI extracts the places mentioned, removes duplicates, groups them by type and location, and adds them to the trip, where users can review and edit them.

[gif goes here]

### AI Itinerary Reality Check

Users can run a reality check on their itinerary. AI reviews the plan and flags problems, such as days that are too packed, places that are far apart, or places that may be closed, and gives a feasibility score with suggestions.

[gif goes here]

### Group Trip Planner

A trip organizer can invite friends with a shareable link. Each member enters their name and describes their preferences in plain language, and AI generates an itinerary that balances everyone's interests and explains the trade-offs it made.

[gif goes here]

### Plan B Replanner

During a trip, users can choose a reason for changing plans, such as bad weather, a closed attraction, low energy, or going over budget. AI rearranges the rest of the day based on the remaining time, budget, and activities.

[gif goes here]

### Reset Database

Users can reset the database to its default state with sample trips, destinations, and activities.

[gif goes here]


## Installation Instructions

TravelNest is currently in the planning stage. Exact commands and
environment variables will be added once the project setup is complete.

The planned installation process is:

1. Clone the project repository.
2. Install frontend dependencies in the `client` folder.
3. Install backend dependencies in the `server` folder.
4. Create a PostgreSQL database.
5. Configure environment variables using the provided `.env.example` file.
6. Run the database setup and seed commands.
7. Start the Express backend.
8. Start the React frontend.
9. Open the local URL displayed in the frontend terminal.

