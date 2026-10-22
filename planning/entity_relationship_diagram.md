# Entity Relationship Diagram

Reference the Creating an Entity Relationship Diagram final project guide in the course portal for more information about how to complete this deliverable.

## Create the List of Tables

| Table | Purpose | Relationships |
|-------|---------|---------------|
| `users` | A player and their location (used for real weather) | Has exactly one `pets`; has many `items` (custom café items they created) |
| `pets` | A user's virtual pet and its stats and coins | Belongs to one `users`; has many `journal_entries`; many-to-many with `items` |
| `items` | Everything that can be owned: café food and drinks, shop outfits, crops, and fish | Many-to-many with `pets`; has many `activities` (as a reward); optionally belongs to one `users` (creator) |
| `pet_items` | Join table between pets and items (the pet's inventory) | Belongs to one `pets` and one `items` |
| `activities` | Things a pet can do when it goes out, such as farming, fishing, or working | Has many `journal_entries`; optionally rewards one `items` |
| `journal_entries` | A log of every action a pet takes and how its stats and coins changed | Belongs to one `pets`; optionally one `activities` and one `items` |
| `mood_playlists` | The Spotify playlist used for each pet mood | Lookup table (no foreign keys) |

**Relationship summary**

- **One-to-one:** `users` ↔ `pets` (`pets.user_id` is unique, so each user has exactly one pet)
- **One-to-many:** `pets` → `journal_entries`, `activities` → `journal_entries`, `items` → `activities` (reward item), `users` → `items` (custom café items)
- **Many-to-many (join table):** `pets` ↔ `items` through `pet_items`
- **Unique fields in the join table:** `pet_items.quantity` and `pet_items.is_equipped`

## Add the Entity Relationship Diagram

```mermaid
erDiagram
    users ||--|| pets : "owns"
    users |o--o{ items : "creates"
    pets ||--o{ pet_items : "has in inventory"
    items ||--o{ pet_items : "owned through"
    pets ||--o{ journal_entries : "logs"
    activities ||--o{ journal_entries : "recorded in"
    items ||--o{ activities : "rewarded by"
    items ||--o{ journal_entries : "used in"

    users {
        int id PK
        text username UK
        text avatar_seed
        text city
        numeric latitude
        numeric longitude
        timestamp created_at
    }
    pets {
        int id PK
        int user_id FK, UK
        text name
        text species
        int sprite_id
        text personality
        int hunger
        int energy
        int happiness
        int coins
        int level
        int xp
        int cheers
        timestamp last_cared_at
        timestamp created_at
    }
    items {
        int id PK
        text name
        text category
        text sold_at
        int price
        int sell_price
        int hunger_effect
        int energy_effect
        int happiness_effect
        text image_url
        int created_by FK
    }
    pet_items {
        int pet_id PK, FK
        int item_id PK, FK
        int quantity
        boolean is_equipped
        timestamp acquired_at
    }
    activities {
        int id PK
        text name
        text slug UK
        text description
        int energy_cost
        int min_coins
        int max_coins
        int xp_reward
        int reward_item_id FK
        text_array blocked_weather
        jsonb weather_modifiers
    }
    journal_entries {
        int id PK
        int pet_id FK
        int activity_id FK
        int item_id FK
        text action_type
        text description
        int coins_change
        int energy_change
        int hunger_change
        int happiness_change
        int xp_change
        text weather
        timestamp created_at
    }
    mood_playlists {
        text mood PK
        text spotify_playlist_id
        text playlist_name
    }
```

### users

| Column Name | Type | Description |
|-------------|------|-------------|
| id | serial | primary key |
| username | text | unique display name |
| avatar_seed | text | seed used to generate the owner's avatar with the DiceBear API |
| city | text | the user's city, shown on the weather card |
| latitude | numeric | used to call the Open-Meteo weather API |
| longitude | numeric | used to call the Open-Meteo weather API |
| created_at | timestamp | when the user joined |

### pets

| Column Name | Type | Description |
|-------------|------|-------------|
| id | serial | primary key |
| user_id | integer | foreign key → `users.id`, unique (one-to-one) |
| name | text | the pet's name (1–20 characters) |
| species | text | the pet's species, such as Pikachu or Eevee |
| sprite_id | integer | PokeAPI ID used to load the pet's sprite |
| personality | text | cheerful, sleepy, curious, etc. |
| hunger | integer | 0–100 (`CHECK` constraint) |
| energy | integer | 0–100 (`CHECK` constraint) |
| happiness | integer | 0–100 (`CHECK` constraint) |
| coins | integer | current coin balance, can never go below 0 (`CHECK (coins >= 0)`) |
| level | integer | the pet's level (default `1`) |
| xp | integer | experience toward the next level |
| cheers | integer | number of cheers from other players (default `0`) |
| last_cared_at | timestamp | used to calculate how much stats have dropped over time |
| created_at | timestamp | when the pet was adopted |

### items

| Column Name | Type | Description |
|-------------|------|-------------|
| id | serial | primary key |
| name | text | name of the item (e.g., Straw Hat, Iced Latte, Carrot) |
| category | text | `food`, `drink`, `hat`, `clothes`, `shoes`, `accessory`, `crop`, or `fish` (used for filtering) |
| sold_at | text | `cafe`, `shop`, or `none` (crops and fish are only earned, not bought) |
| price | integer | price in coins |
| sell_price | integer | coins the pet gets back when selling the item |
| hunger_effect | integer | change to hunger when used (food and drinks only) |
| energy_effect | integer | change to energy when used |
| happiness_effect | integer | change to happiness when used |
| image_url | text | image of the item |
| created_by | integer | foreign key → `users.id` (nullable); set when a user creates a custom café item, `null` for built-in items |

### pet_items (join table)

| Column Name | Type | Description |
|-------------|------|-------------|
| pet_id | integer | foreign key → `pets.id` (part of composite primary key) |
| item_id | integer | foreign key → `items.id` (part of composite primary key) |
| quantity | integer | how many of this item the pet owns (`CHECK (quantity > 0)`) |
| is_equipped | boolean | whether the pet is currently wearing this item (default `false`) |
| acquired_at | timestamp | when the pet first got the item |

### activities

| Column Name | Type | Description |
|-------------|------|-------------|
| id | serial | primary key |
| name | text | name of the activity (e.g., Farm, Fish at the Lake) |
| slug | text | unique short name used in the route `POST /api/pets/:id/actions/:slug` |
| description | text | short description of the activity |
| energy_cost | integer | energy the pet needs and spends |
| min_coins | integer | minimum coins earned |
| max_coins | integer | maximum coins earned |
| xp_reward | integer | XP earned |
| reward_item_id | integer | foreign key → `items.id` (nullable), e.g., farming gives carrots |
| blocked_weather | text[] | weather types that block this activity (e.g., `{rain, storm}` for a picnic) |
| weather_modifiers | jsonb | reward multipliers by weather, e.g., `{"rain": 2.0}` for farming |

### journal_entries

| Column Name | Type | Description |
|-------------|------|-------------|
| id | serial | primary key |
| pet_id | integer | foreign key → `pets.id` |
| activity_id | integer | foreign key → `activities.id` (nullable) |
| item_id | integer | foreign key → `items.id` (nullable) |
| action_type | text | `adopt`, `activity`, `buy`, `use`, `sell`, `equip`, `gift_sent`, `gift_received`, `level_up`, or `music` |
| description | text | readable summary, e.g., "Went farming (rainy, x2 crops)" |
| coins_change | integer | change in coins |
| energy_change | integer | change in energy |
| hunger_change | integer | change in hunger |
| happiness_change | integer | change in happiness |
| xp_change | integer | change in XP |
| weather | text | the real weather at the time of the action |
| created_at | timestamp | when the action happened |

### mood_playlists

| Column Name | Type | Description |
|-------------|------|-------------|
| mood | text | primary key: `happy`, `sleepy`, `hungry`, `sad`, or `energetic` |
| spotify_playlist_id | text | Spotify playlist ID played for this mood |
| playlist_name | text | name shown on the Pet Home page |
