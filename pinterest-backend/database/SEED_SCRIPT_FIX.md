# Fix for the supplied 32-pin seed script

Your PHP connection uses the database `PinterestFeedDB`. At the top of the supplied seed script, replace:

```sql
USE pinterest_db;
```

with:

```sql
USE PinterestFeedDB;
```

Run the script only after a user exists in `Users`. The script's 32-row `INSERT INTO Pins ... VALUES` block is not idempotent: running it twice will create duplicate Pins. Run it once only after correcting the database name.
