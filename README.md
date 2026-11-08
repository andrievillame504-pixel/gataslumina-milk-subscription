## My system: GatasLumina: Fresh Milk Subscription

*Developer:* Einan Andrie Mamenting (BSIT-3B)

### The problem in my own words
A local dairy delivers fresh milk to its subscribers every morning, but the delivery list is still written by hand. When a customer is away, they just text the dairy, and the message can be missed or forgotten. Because of this, the drivers sometimes deliver milk to houses with nobody home. My system will make the daily delivery list automatically so it is always correct.

### Roles
| Role | What they can do |
| --- | --- |
| Dairy staff | Add, edit, and delete milk plans, see all subscriptions, and mark deliveries as done |
| Subscriber | Log in, manage their own subscription, and pause delivery dates at least one day ahead |

### Resources (my database tables)
| Resource | Fields |
| --- | --- |
| users | id, name, email, password_hash, role |
| plans | id, name, bottles_per_day, price |
| subscriptions | id, user_id, plan_id, start_date, status |
| pauses | id, subscription_id, pause_date |
| deliveries | id, subscription_id, delivery_date, bottles, status |

### Key feature
The system makes the delivery list for each day using only active subscriptions and leaves out the paused dates. At the end of the month, the bill only counts bottles that were really delivered. This is done in PHP, so nobody can cheat it by changing the React page or calling the API directly.

### Rules (who can do what)
- Only dairy staff can add, edit, or delete plans.
- Only dairy staff can mark a delivery as done.
- A subscriber can only see and change their own subscription and pause dates.
- A pause date must be at least one day ahead, and PHP rejects it if it is not.
- Every API endpoint checks the user's role on the server.