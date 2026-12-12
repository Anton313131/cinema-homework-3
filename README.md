# Cinema booking API

GoIT Homework 3. The cinema API from Homework 2 now stores its data in MongoDB through Mongoose. The routes and their responses stay the same: manage films and halls, browse showings, and book or cancel seats.

## Run locally

Use Node.js 22 or later and Docker with Docker Compose. Run these commands from the repository root:

```sh
# 1. Install dependencies
npm ci

# 2. Create the environment file
cp .env.example .env

# 3. Start MongoDB
docker compose up -d --wait

# 4. Optional: fill the database with sample data
npm run seed

# 5. Start the API in development mode
npm run start:dev
```

The example `.env` lists every variable with sample values:

```dotenv
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/cinema
```

`MONGODB_URI` is required. The API validates the environment at startup and does not start without it.

Open the route and request schemas for the running API. [Swagger UI](http://localhost:3000/docs)

## Data model

MongoDB stores three collections: `films`, `halls` and `showings`.

- A hall stores only `name`, `rows` and `seatsPerRow`. The API computes its seats from these numbers.
- A showing references its film and hall by ObjectId and stores `startsAt` and `price`.
- A showing also contains its `seats` array, one element per hall seat with `row`, `seat` and `bookingId`, and its `bookings` array. A seat is free while its `bookingId` is `null`.

### Why seats and bookings live inside the showing

A booking does two things at once: it marks seats as taken and stores the booking record. In MongoDB an update of a single document is atomic, but changing several documents together needs a multi-document transaction, and transactions need a replica set.

Because the seats and the bookings of a showing are in the same document, one `updateOne` does both. Its filter uses `$elemMatch` to require that every requested seat is still free, `$set` with `arrayFilters` writes the booking id into those seats, and `$push` adds the booking. If any seat is already taken, the filter matches nothing, the document stays unchanged, and the API returns 409. Two parallel requests for the same seat run one after another, so the second one gets 409. Cancelling works the same way: one update clears `bookingId` on the seats and removes the booking with `$pull`.

Embedding fits here because the arrays are bounded. A hall has a few hundred seats at most, and a showing cannot have more bookings than seats, so the showing document cannot grow without limit. If bookings piled up for years without a limit, a separate collection would be the better choice.

## Verify the API

- Start with an empty database (`docker compose down -v && docker compose up -d --wait`). In VS Code REST Client, run [requests.http](requests.http) from top to bottom. The comment above each request gives the expected status. IDs are taken from variables, so nothing needs to be copied by hand.
- To browse sample data, run `npm run seed`. It adds two films, two halls, four showings on different dates and one booking. Running it again skips documents that already exist, so it creates no duplicates.

## IDs

Every ID is a MongoDB ObjectId: 24 hexadecimal characters, for example `665f1c2b9d3e4a0012345678`. A route parameter, the `filmId` filter or a body field with another format gets 400 before the database is queried. A well-formed ID of a missing document gets 404. Responses return `id` as a string.

## Browse showings

`GET /showings` returns `items`, `total`, `page`, and `limit`. The default is page 1 with up to 20 items in ascending start-time order. Filter by `filmId` or `date`, set `limit` to a value from 1 to 100, or use `sort=desc` to see the latest showings first. Showings that start at the same time appear in ascending ID order. Filtering, sorting and paging run in MongoDB. Each item includes `filmTitle` and `hallName`, filled in with `populate`.

## Date and price conventions

Showing start times are stored and returned in UTC. A start time without an offset is interpreted as UTC. The optional `date` query parameter uses `YYYY-MM-DD` and matches the UTC day of the showing. For example, a start time of `2099-01-02T00:30:00+02:00` matches `date=2099-01-01`.

Prices and totals are integer kopecks. A ticket priced at `12500` costs 125 UAH. Seat coordinates start at 1.
