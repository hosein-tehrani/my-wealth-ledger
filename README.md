# My Wealth Ledger

FUNDBOX

Complete Product, UX/UI, Architecture & Engineering Specification

Build a complete production-quality personal asset and fund management PWA called Fundbox.

Fundbox is a private/personal asset management application.

It does NOT handle:

real money

bank accounts

payment gateways

brokerage

trading

deposits into financial institutions

withdrawals from financial institutions

It only records the user's declared asset quantities and movements.

Examples:

"I added 20,000,000 Toman to my assets."

"I added 2.3500 grams of 24K gold."

"I withdrew 500 USD."

"I transferred 3.0000 grams of gold into the Migration Fund."

The system tracks:

ownership

quantities

available quantities

invested/allocated quantities

transactions

fund participation

member shares

valuation

historical activity

1. TECHNOLOGY STACK

Use:

Next.js

TypeScript

React

App Router

Tailwind CSS

shadcn/ui

SQLite

Prisma ORM

Zod

TanStack Query where appropriate

Zustand for client-side global state where useful

PWA support

secure server-side authentication

HttpOnly cookies

The application must be a real full-stack Next.js application.

Use:

Next.js
    ↓
React UI
    ↓
Next.js Server Actions / Route Handlers
    ↓
Application Services
    ↓
Repositories
    ↓
Prisma
    ↓
SQLite


Do NOT replace the requested architecture with:

Supabase

Firebase

PostgreSQL

Lovable Cloud database

MongoDB

another hosted database

SQLite is intentional.

The project must remain self-hostable.

2. PROJECT PHILOSOPHY

Fundbox is a visual asset ledger.

The most important concept is:

A user's total ownership does NOT decrease when they invest in a fund.

Instead, the system separates:

TOTAL OWNED
INVESTED / ALLOCATED
AVAILABLE


Formula:

available = totalOwned - allocated


Example:

Personal Gold

Total owned:
20.5000 g

Invested in funds:
7.0000 g

Available:
13.5000 g


If the user invests 7g:

Before:

total = 20g
allocated = 0g
available = 20g


After:

total = 20g
allocated = 7g
available = 13g


The user's total ownership is still:

20g


The 7g is simply marked as invested/allocated.

This is a fundamental business rule.

3. FINANCIAL INVARIANTS

These rules must NEVER be violated.

Rule 1 — No overdraft

A user can never withdraw or transfer more than:

available quantity


Rule 2 — Fund share ownership

A fund member can withdraw only their own share.

If:

Hosein = 7g
Ali = 8g


Hosein cannot withdraw Ali's 8g.

Rule 3 — Owner has no financial privilege

The Fund Owner can manage the fund.

The Owner can NOT withdraw another member's assets.

The Owner can withdraw only their own share.

Rule 4 — Atomic financial operations

Every multi-step financial operation MUST be a database transaction.

If one part fails:

ROLLBACK EVERYTHING


Never leave partial transfers.

Operations requiring atomic transactions include:

personal deposit

personal withdrawal

transfer to fund

fund withdrawal

member removal

member leaving

owner leaving

owner transfer

fund destruction

creation of an automatically missing fund box

Rule 5 — Historical records are immutable

Financial history must never be edited or deleted.

Corrections must be represented by new transactions.

Rule 6 — Never use floating point for financial quantities

Use Decimal / Prisma Decimal or an equivalent safe representation.

Precision:

Gold:       4 decimals
Currencies: 2 decimals
Toman:      0 decimals
Rial:       0 decimals


4. ASSET TYPES

Fundbox supports three conceptual categories:

Iranian currency

Internally the canonical currency is:

RIAL


Toman is a display/input denomination.

Conversion:

1 Toman = 10 Rial


Do NOT create separate independent Toman and Rial balances.

A user's profile determines whether they see/input:

Rial


or:

Toman


Backend canonical representation remains Rial.

5. GOLD

Support only:

24K Gold


Gold is measured in grams.

Precision:

4 decimal places


Example:

2.3575 g


Do not support 18K gold as a user asset in version 1.

The price provider mapping for 24K gold must be configurable because external provider symbol conventions may change.

6. FOREIGN CURRENCIES

Support all currencies that can be valued by the configured Price Provider.

Examples include:

USD

EUR

GBP

CHF

AED

CAD

AUD

JPY

CNY

TRY

etc.

The full supported catalog must be searchable.

However:

Initial UI

Show only the 10 most important/popular currencies.

Admin

Admin can enable additional supported currencies.

Do NOT hardcode the application around exactly 10 currencies.

The asset system must support expansion without schema redesign.

7. DEFAULT BOX

This is mandatory.

When a user is created:

Create ONLY:

Toman Box


Do NOT automatically create:

Gold

USD

EUR

CHF

other currencies

When a fund is created:

Create ONLY:

Toman Box


Additional asset boxes are created only when needed.

8. PERSONAL ASSET BOX

Each user can create unlimited asset boxes.

A Box contains:

id
userId
name
assetType
assetCode
color
sortOrder
createdAt
updatedAt


Example:

Gold
USD
EUR
Toman


9. BOX EDITING

After creation:

Editable:

name

color

NOT editable:

asset type

asset code

For example:

USD → EUR


is NOT allowed.

Instead:

create EUR Box

optionally move/withdraw USD

delete USD Box only when empty

10. PERSONAL BOX UI

Create beautiful modern cards.

Example:

┌─────────────────────────────┐
│ 🪙 Gold                     │
│                             │
│ 20.5000 g                   │
│                             │
│ Available                   │
│ 13.5000 g                   │
│                             │
│ Invested                    │
│ 7.0000 g                    │
│                             │
│ Current value               │
│ ≈ 350,000,000 تومان         │
│                             │
│ [ واریز ] [ برداشت ]        │
│                             │
│ [ انتقال به صندوق ]         │
└─────────────────────────────┘


The invested portion must use the same Box color with lower opacity.

11. PERSONAL DEPOSIT

User can add an amount to a personal Box.

Example:

Gold
+2.3500 g


or:

USD
+500.00


or:

Toman
+20,000,000


Every deposit creates an immutable financial transaction.

12. PERSONAL WITHDRAWAL

User can withdraw from their available balance.

Available means:

totalOwned - invested


The UI must clearly show:

Total
Invested
Available


before withdrawal.

The user can press:

[ همه ]


to automatically put the entire available quantity into the input.

Server-side validation is still mandatory.

13. TRANSFER TO FUND

User can transfer available assets to a Fund.

This does NOT reduce total personal ownership.

Example:

Personal Gold

Total:
20g

Available:
13g

Invested:
7g


If the user transfers another 3g:

Total:
20g

Available:
10g

Invested:
10g


Fund:

User share:
10g


14. PERSONAL HISTORY

Personal history has two tabs.

Tab 1 — Financial History

This is the default and primary tab.

Show:

deposits

withdrawals

fund contributions

fund withdrawals

The historical transaction amount must be displayed only in its original asset.

Example:

+500 USD


NOT:

+500 USD
≈ 25,000,000 Toman


Historical transactions do not change their original value because of future price changes.

Tab 2 — Activity History

Contains:

Box created

Box renamed

Box color changed

Fund created

Invitation sent

Invitation accepted

Invitation rejected

Joined fund

Left fund

etc.

15. DASHBOARD

The first page is:

My Assets


Mobile-first.

Header:

سلام حسین 👋


Main KPIs:

Total Assets
Available Assets
Invested in Funds


These values must never be confused.

16. PORTFOLIO VALUATION

There are two different concepts.

Profile denomination

The Profile page contains:

Rial
Toman


This determines how Iranian currency values and financial inputs are displayed.

Dashboard valuation selector

Beside portfolio charts, users can dynamically choose:

Toman
Rial
USD
EUR
CHF
Gold
...


This is only a viewing/conversion preference.

It does NOT change the profile denomination.

Example:

Total Assets

[ EUR ▼ ]

≈ 8,420 EUR


User can switch to:

USD


and see:

≈ 9,100 USD


or:

Gold


and see:

≈ 2.3100 g


The underlying asset quantities never change.

17. PORTFOLIO PIE CHART

Dashboard contains a beautiful responsive Donut/Pie Chart.

Example:

Gold       31%
EUR        28%
USD        19%
Toman      22%


Calculation:

Convert every asset to Rial.

Calculate total portfolio Rial value.

Calculate each asset's percentage.

Formula:

assetValueRial / totalPortfolioValueRial


The selected display currency does NOT affect the percentage.

Use the user's Box colors.

18. DASHBOARD FUND TRANSFER

User must be able to transfer assets into a Fund from:

Personal Box card on Dashboard

Fund detail page

Do not force the user to navigate through multiple screens.

19. BOX SORTING

Personal boxes are reorderable.

Use drag-and-drop on desktop/mobile where practical.

Persist:

sortOrder


Default:

Toman Box


must appear first.

20. PERSONAL BOX DELETION

A personal Box can only be deleted if:

totalOwned = 0
allocated = 0


If it contains any asset:

Do not delete.

If any amount is invested:

Do not delete.

Financial history must remain intact.

21. FUNDS

Every user can create unlimited funds.

Fund roles:

OWNER
MEMBER


No other roles.

22. FUND CREATION

Fund creation form:

Name
Description
Color
Target enabled
Target amount
Target asset


Target is optional.

Example:

Migration Fund

Target:
10,000 EUR


Default Fund Box:

Toman


Only.

23. FUND BOXES

Owner can create additional Fund Boxes:

Gold
USD
EUR
CHF
etc.


Each Fund Box:

id
fundId
assetType
assetCode
name
color
sortOrder
createdAt
updatedAt


24. AUTOMATIC FUND BOX CREATION

Important behavior:

If a user wants to transfer:

USD


into a Fund that does not have a USD Box:

Automatically:

create Fund USD Box

use the user's personal USD Box color

transfer the requested amount

record the transaction

The Owner can later change the Fund Box name/color.

Only the Owner can edit Fund Box metadata.

25. FUND OWNERSHIP

Every Fund Box must track every member's share separately.

Example:

Migration Fund

Gold:
Total: 20g

Hosein:
7g

Ali:
8g

Sara:
5g


Never store only an anonymous Fund Box balance.

Every quantity must be attributable to a member.

26. FUND CONTRIBUTION

Contribution flow:

Personal Box
      ↓
Fund Box


Only same-asset transfers are allowed.

Allowed:

USD → USD
EUR → EUR
Gold → Gold
Toman → Toman


Not allowed:

USD → EUR
Gold → USD


There is no asset exchange feature in version 1.

27. FUND CONTRIBUTION AVAILABILITY

A user may contribute only:

available personal quantity


Example:

Personal USD

Total:
1,000

Invested:
700

Available:
300


Maximum contribution:

300


Never 1,000.

28. FUND WITHDRAWAL

Member can withdraw only their own share.

Example:

Fund USD

Hosein:
700

Ali:
300


Hosein can withdraw:

0 - 700


but never:

701


When withdrawn:

Fund allocation decreases
Personal available quantity increases


If the personal Box doesn't exist:

Create it automatically.

29. USE ALL BUTTON

Both:

Withdraw
Transfer to Fund


must have:

[ همه ]


When clicked:

For personal transfer:

amount = personal available quantity


For fund withdrawal:

amount = current member share


30. FUND DASHBOARD

Fund list contains:

My Funds

Funds where current user is Owner.

Participating Funds

Funds where current user is Member.

Top section:

Total Invested in Funds


with valuation selector.

31. FUND CARD

Fund card displays:

Fund name
description
target
progress
my share
member count
status


Use a beautiful premium card.

32. FUND TARGET

Example:

6,250 / 10,000 EUR

████████████░░░░

62.5%


Use a cylindrical/tank-style visualization.

The visualization should have:

depth

subtle 3D effect

liquid-like fill

glass container

smooth animation

If target is exceeded:

11,500 / 10,000 EUR
115%


Do not cap underlying progress.

If target is disabled:

show total without progress.

33. FUND DETAIL PAGE

Sections:

Header

Total value

Target

Cylindrical progress

Valuation selector

Fund Boxes

My shares

Members

Actions

Financial History

Activity History

34. FUND HISTORY

Two tabs.

Financial History

Default.

Show:

Hosein
+500 EUR

Ali
-200 USD


Show only original asset quantity.

Do not show historical converted values.

Activity History

Show:

Hosein invited Ali
Ali joined
EUR Box created
Target changed
Ownership transferred
Member removed
Fund closed


35. HISTORY PAGINATION

Desktop:

20 records per page.

Server-side pagination.

Mobile:

20 initial records and load more/infinite scrolling.

Never load the entire history.

36. FUND HISTORY FILTERS

Support:

member

asset

operation type

date from

date to

Filters should be responsive.

On mobile use a filter Bottom Sheet.

37. INVITATIONS

Users can invite others by one universal identifier field:

username / email / phone


The same identifier concept is used for login.

Email and phone are searchable only if the user has added them to their profile.

Identifiers must be unique.

38. INVITATION STATES

Use:

PENDING
ACCEPTED
REJECTED
CANCELLED


A rejected invitation can be sent again.

Do not create duplicate pending invitations.

39. INVITATION UX

Pending invitations appear in the Funds page.

Show a badge on the Funds navigation item if pending invitations exist.

No separate notification center is required.

40. MEMBER LEAVING FUND

A MEMBER can leave.

Before membership is removed:

All of their assets from all Fund Boxes must be returned to their personal Boxes.

Example:

Gold:
2g

EUR:
400

USD:
150


Everything returns.

Only after ALL transfers succeed:

membership removed


If anything fails:

ROLLBACK EVERYTHING


41. OWNER LEAVING FUND

If Owner is the only member:

Owner leaves
→ all assets return
→ Fund closes


If other members exist, Owner must choose:

Option A

Transfer ownership to another Member.

Option B

Destroy the Fund.

42. OWNERSHIP TRANSFER

Owner selects a member.

Confirmation:

Transfer ownership to Ali?


Require current password.

After success:

Old Owner → MEMBER
New Owner → OWNER


Atomic operation.

43. FUND DESTRUCTION

Destroying a Fund is irreversible.

Confirmation:

⚠️ Destroy Fund

All members' assets will be returned
to their personal Boxes.

This action cannot be undone.

Type the Fund name:

[ Migration Fund ]

[ Cancel ] [ Destroy ]


Do NOT ask for password.

Typing exact Fund name is sufficient.

When destroyed:

return all member allocations

remove active memberships

preserve financial history

mark Fund CLOSED

The Fund can never be reactivated.

44. CLOSED FUNDS

Closed funds:

cannot receive contributions

cannot receive members

cannot create transactions

cannot change target

cannot be reopened

cannot be reactivated

They remain available for historical viewing.

45. OWNER POWERS

Owner can:

edit Fund name

edit description

edit Fund color

change target

add Fund Boxes

rename Fund Boxes

change Fund Box colors

delete empty Fund Boxes

invite members

remove members

transfer ownership

destroy Fund

Owner cannot:

withdraw member assets

modify member balances

bypass available balance rules

46. MEMBER REMOVAL

Owner can remove a member.

Before removal:

All member shares must return to personal Boxes.

Example:

Gold: 2g
EUR: 400
USD: 150


All must be returned.

Only then remove membership.

Atomic transaction.

47. PROFILE / SETTINGS

Profile IS the Settings page.

No separate Settings page.

Fields:

Avatar
First Name
Last Name
Username
Email
Phone
Current Password
New Password
Display Currency
Theme


48. PROFILE IDENTIFIERS

Username:

unique

Email:

optional

unique if provided

Phone:

optional

unique if provided

The same identifier field is used for:

Login

Fund invitations

49. LOGIN

One identifier input:

username / email / phone


Password:

password


Example:

┌─────────────────────────────┐
│ Fundbox                     │
│                             │
│ username / email / phone    │
│ [_______________________]   │
│                             │
│ password                    │
│ [_______________________]   │
│                             │
│ [ ورود ]                    │
└─────────────────────────────┘


50. AUTHENTICATION

Use secure session cookies.

Cookie/session duration:

3 days


The user should not need to login again during the valid 3-day session.

Use:

HttpOnly

Secure in production

SameSite

server-side session validation

Never store authentication tokens in:

localStorage
sessionStorage


51. PASSWORD SECURITY

Never store plaintext passwords.

Use:

Argon2id


or an equally strong password hashing implementation.

Changing password requires:

Current password
New password


Admin password reset does not require the user's current password.

52. INITIAL ADMIN BOOTSTRAP

Implement an idempotent server-side seed.

If:

database does not exist


or:

no users exist


create:

username: hossein
password: ۱۲۳۴
role: ADMIN


Password MUST be hashed.

Never store the plaintext password.

Never log the password.

Never create duplicate admin accounts.

Use environment variables:

INITIAL_ADMIN_USERNAME=hossein
INITIAL_ADMIN_PASSWORD=۱۲۳۴


The development defaults may be these values.

Production should allow overriding them.

After first login, strongly encourage changing the initial password.

53. SYSTEM ROLES

System roles:

USER
ADMIN


Fund roles:

OWNER
MEMBER


Keep them separate.

54. ADMIN NAVIGATION

Normal user:

My Assets
Funds
Profile


Admin additionally sees:

Users


Mobile:

Fixed bottom navigation.

Desktop:

Header navigation.

55. ADMIN USER MANAGEMENT

Admin page contains:

Top KPI cards:

Total Users
Active Users
Disabled Users


Search:

name
username
email
phone


User list:

User
Name
Email
Phone
Status
Created
Actions


Actions:

Financial Report
Edit
Reset Password
Disable
Enable


56. USER DISABLE

Users are NEVER physically deleted.

Use:

ACTIVE
DISABLED


Disabled users:

cannot login

cannot perform actions

Admin can enable them again.

Admin cannot disable the last active Admin.

57. ADMIN FINANCIAL REPORT

Admin can click:

Financial Report


for any user.

Read-only.

Show:

Personal Boxes
Total Owned
Available
Invested
Fund Allocations
Current Valuation


Admin cannot:

deposit

withdraw

transfer

modify transactions

modify allocations

58. PRICE PROVIDER ARCHITECTURE

This is a critical architectural requirement.

Do NOT couple the business logic directly to Servix.

Create an interface:

interface PriceProvider {
  getLatestPrices(assetCodes?: string[]): Promise<PriceQuote[]>
  getPrice(assetCode: string): Promise<PriceQuote>
  getSupportedAssets(): Promise<SupportedAsset[]>
}


Initial implementation:

ServixPriceProvider


Future implementations could be:

AlternativePriceProvider
MockPriceProvider
ManualPriceProvider


The rest of the application must depend on the abstraction.

59. SERVIX INTEGRATION

Use Servix as the initial external price provider.

Current API pattern:

GET https://servix.cc/api/v1/assets


or:

GET https://servix.cc/api/v1/assets/{assetName}


Authentication:

X-API-Key: SERVER_SIDE_SECRET


Servix returns fields including:

code
name
slug
labelEn
labelFa
value
businessTime


Use:

code


as the stable provider symbol.

Use:

labelFa


for Persian UI.

Use:

businessTime


to determine the age/freshness of the market price.

Do not determine freshness only from HTTP request time.

Servix's _RLS symbols are Rial-based.

For Toman display:

Rial value / 10


60. SERVIX API KEY SECURITY

NEVER hardcode the API key in source code.

NEVER expose it to the browser.

NEVER put it in:

React components

Zustand

localStorage

sessionStorage

public environment variables

Git

API responses

logs

Use:

SERVIX_API_KEY


as a server-only environment variable.

The browser must call Fundbox:

Browser
 ↓
Fundbox backend
 ↓
Servix


Never:

Browser
 ↓
Servix


61. PRICE CACHE

Store prices in SQLite.

Default cache lifetime:

2 hours


Configuration:

PRICE_CACHE_TTL_SECONDS=7200


Do NOT hardcode 7200 throughout the application.

If later changed to:

14400


the application should work without architectural redesign.

62. PRICE SNAPSHOT

Store at least:

assetCode
value
unit
businessTime
fetchedAt
provider
status


Distinguish:

businessTime


from:

fetchedAt


because they represent different things.

63. PRICE FETCH FLOW

When Dashboard/Fund valuation requires prices:

Browser
   ↓
Fundbox Backend
   ↓
SQLite Price Cache
   │
   ├── Fresh
   │     ↓
   │   return cached price
   │
   └── Missing/Stale
         ↓
     PriceProvider
         ↓
     ServixPriceProvider
         ↓
       Servix
         ↓
     validate
         ↓
     save snapshot
         ↓
       return


Do NOT call Servix from every browser request.

Do NOT call Servix directly from the browser.

Where practical, deduplicate simultaneous refreshes to avoid multiple users triggering duplicate external requests.

64. PRICE FRESHNESS

Support:

FRESH
STALE
UNAVAILABLE


If stale:

Show a subtle warning.

Example:

🟠 آخرین قیمت دریافت‌شده مربوط به
۲ ساعت و ۳۷ دقیقه قبل است.


Never pretend stale data is live.

65. SERVIX CATALOG

Use Servix's supported asset/catalog information where available.

The asset system must be able to discover supported provider symbols.

Admin can enable more currencies from the available catalog.

Each configured asset should contain information similar to:

providerCode
assetType
labelFa
labelEn
precision
enabled
isPopular
displayOrder


Do not make the business model dependent on Servix-specific names.

66. GOLD PROVIDER MAPPING

24K Gold must have a configurable provider mapping.

Conceptually:

GOLD_24K
    ↓
configured provider symbol


Do not scatter Servix-specific gold symbols throughout the codebase.

67. VALUATION SERVICE

Create:

ValuationService


It converts:

Asset A
→ Rial
→ Target Asset


Example:

USD
→ Rial
→ EUR


or:

Gold
→ Rial
→ USD


The valuation service must be provider-independent.

It should return:

convertedValue
sourcePriceTimestamp
valuationStatus


68. CENTRAL CLIENT PRICE STATE

Use Zustand for client-side cached valuation state where appropriate.

The client may store:

latest price snapshot
selected valuation currency


The client state is a cache/view state only.

The backend/database remains authoritative.

Never store:

authentication tokens

passwords

financial mutation authority

in Zustand.

69. DATABASE

Use:

SQLite
Prisma


Use migrations.

Core tables should conceptually include:

User
Session

UserPreference

AssetType
AssetCatalog
PriceSnapshot

PersonalBox
PersonalTransaction

Fund
FundMember
FundInvitation

FundBox
FundAllocation
FundTransaction
FundActivity

AuditLog


Use normalized relations.

70. DATABASE CONSTRAINTS

Use database constraints where possible:

unique username

unique normalized email

unique normalized phone

unique session

unique active membership per user/fund

valid statuses

foreign keys

useful indexes

createdAt indexes

user/fund indexes

asset indexes

Enable SQLite foreign keys.

71. IDENTIFIER NORMALIZATION

Normalize:

username
email
phone


for uniqueness.

Email:

case-insensitive.

Username:

consistent normalization.

Phone:

consistent normalized format.

Never allow duplicate normalized identifiers.

72. TIME STORAGE

Store all timestamps in UTC.

Use:

createdAt
updatedAt
businessTime
fetchedAt
closedAt


Frontend displays localized Persian/Jalali dates.

Example:

۱۰ مرداد ۱۴۰۵
۱۸:۴۲


Never store formatted Jalali strings as canonical timestamps.

73. FINANCIAL TRANSACTION MODEL

Every financial transaction must preserve the original asset quantity.

Conceptual fields:

id
userId
fundId nullable
personalBoxId nullable
fundBoxId nullable
assetCode
amount
direction
type
note
createdAt


Transaction amount is always the actual asset.

Never store converted Toman/Rial value as the transaction amount.

74. AUDIT / ACTIVITY MODEL

Important non-financial actions should create Activity records.

Examples:

BOX_CREATED
BOX_UPDATED
FUND_CREATED
FUND_UPDATED
INVITATION_SENT
INVITATION_ACCEPTED
INVITATION_REJECTED
MEMBER_REMOVED
MEMBER_LEFT
OWNERSHIP_TRANSFERRED
FUND_CLOSED


75. SECURITY

Implement:

secure password hashing

HttpOnly sessions

Secure cookie in production

SameSite protection

CSRF protection where applicable

server-side authorization

Zod validation

rate limiting for authentication

brute-force protection

secure headers

no secrets in client

no secrets in logs

Never trust client-side roles.

Every protected route must verify:

+
authorization


on the server.

76. PWA

Fundbox must be a high-quality PWA.

Implement:

manifest

service worker

standalone mode

icons

splash/background

app shell caching

offline detection

offline indicator

cached read-only data where appropriate

install prompt

Support Android/Chrome installation.

Support iOS Safari installation guidance.

77. PWA INSTALL BANNER

On supported browsers show:

📱 Fundbox را نصب کن

دسترسی سریع‌تر و تجربه بهتر
روی موبایل.

[ نصب برنامه ]

[ دیگر نشان نده ]


Use the browser's actual install prompt.

Do not fake installation.

78. IOS INSTALL GUIDE

On iOS Safari:

Fundbox را به صفحه اصلی اضافه کن

1. Share را بزن
2. Add to Home Screen را انتخاب کن

[ متوجه شدم ]

[ دیگر نشان نده ]


Detect standalone mode.

Do not show the prompt if already installed.

79. PWA DISMISSAL

If user clicks:

دیگر نشان نده


save:

pwa-install-dismissed=true


in localStorage.

This is acceptable because it is UI preference.

Authentication must NOT use localStorage.

80. OFFLINE MODE

When offline:

Show:

🟠 آفلاین


persistently but elegantly.

Allowed:

cached app shell

cached previous dashboard

cached previous prices

cached read-only fund information

Not allowed:

deposit

withdrawal

fund contribution

fund withdrawal

create fund

invite

accept invitation

reject invitation

edit profile

change password

any financial mutation

Mutation controls must be disabled.

Show a clear explanation.

81. NAVIGATION

Mobile

Fixed bottom navigation.

Normal User:

🏠 دارایی‌های من
📦 صندوق‌ها
👤 پروفایل


Admin:

🏠 دارایی‌های من
📦 صندوق‌ها
👤 پروفایل
🛡 کاربران


Desktop

Use top header navigation.

Do not show bottom navigation on desktop.

82. VISUAL STYLE

The design should be:

Modern + Cute + Elegant + Premium + Personal

Not:

childish

generic banking

boring SaaS

overly corporate

flat generic dashboard

Use:

premium cards

glassmorphism

subtle gradients

rounded corners

soft shadows

dimensional illustrations

elegant typography

smooth micro-interactions

polished charts

beautiful empty states

responsive layouts

83. 3D SVG STYLE

Use custom SVG illustrations with dimensional depth.

Examples:

gold coin

wallet

currency

fund cylinder

target

portfolio

safe

avatar

Use:

layered gradients

highlights

shadows

subtle depth

glass effects

Avoid generic flat clipart.

Prefer SVG.

84. DESIGN SYSTEM

Create:

/design-system.md


It must document:

color tokens

typography

spacing

radii

shadows

glass surfaces

buttons

inputs

cards

charts

dialogs

bottom sheets

dark mode

light mode

asset colors

fund colors

accessibility

animation

responsive breakpoints

Use CSS variables/design tokens.

Do not scatter raw colors throughout the project.

85. THEME

Support:

Light
Dark


Theme switch exists in Profile.

Persist theme locally.

If no preference exists:

respect system preference.

Both themes must look intentionally designed.

86. ASSET COLORS

Provide a tasteful predefined color palette.

Users choose Box colors when creating a Box.

The same color is used for:

Box

chart segment

Fund representation

Invested/allocated visualization uses the same color with reduced opacity.

87. MOBILE UX

Mobile is primary.

Use:

bottom sheets

touch-friendly buttons

minimum 44px touch targets

sticky actions where appropriate

keyboard-aware forms

safe-area support

responsive charts

compact cards

no accidental horizontal scrolling

88. DESKTOP UX

Desktop should have:

wider container

header navigation

responsive grids

proper data tables

side-by-side cards

larger charts

Do not simply stretch mobile UI.

89. LOADING STATES

Every async section needs a proper loading state.

Use:

skeleton cards

skeleton chart

skeleton table

button loading

inline loading

Avoid unnecessary full-screen spinners.

90. EMPTY STATES

Example:

هنوز دارایی دیگری نداری.

طلا، دلار، یورو یا ارز موردنظرت
را اضافه کن.

[ افزودن دارایی ]


Funds:

هنوز صندوقی نداری.

یک هدف بساز و با دیگران
برای رسیدن به آن همراه شو.

[ ساخت صندوق ]


91. ERROR UX

Errors must be Persian and human-readable.

Never expose:

stack traces

SQL errors

provider secrets

internal exception details

Example:

ارتباط با سرویس قیمت برقرار نشد.
آخرین قیمت ذخیره‌شده نمایش داده می‌شود.


or:

موجودی قابل استفاده کافی نیست.


92. TOASTS

Use tasteful toast notifications for:

successful deposit

successful withdrawal

successful transfer

invitation accepted

profile update

password change

Do not rely on toast alone for critical financial confirmations.

93. FINANCIAL CONFIRMATION

Before important transfers:

انتقال به صندوق مهاجرت

دارایی:
Gold

مقدار:
3.5000 g

از:
طلای من

به:
طلای صندوق مهاجرت

[ لغو ]
[ تأیید انتقال ]


94. ACCESSIBILITY

Implement:

keyboard navigation

focus states

labels

ARIA where needed

accessible dialogs

accessible bottom sheets

accessible charts

color contrast

reduced motion support

screen-reader-friendly content

95. RTL

Primary language:

Persian


Entire application:

RTL


Make sure:

tables

charts

inputs

dialogs

bottom navigation

pagination

icons

behave correctly in RTL.

96. NUMBER FORMATTING

Precision:

Gold:
4 decimals

Currencies:
2 decimals

Rial:
0 decimals

Toman:
0 decimals


Do not show meaningless trailing decimals.

Examples:

2.3500 g
500.00 USD
20,000,000 تومان


For financial quantities, always use locale-aware formatting.

97. API STRUCTURE

Use Next.js Route Handlers and/or Server Actions appropriately.

Conceptual routes:

POST   /api/auth/login
POST   /api/auth/logout
GET    /api/auth/me

GET    /api/assets
POST   /api/assets/boxes
PATCH  /api/assets/boxes/:id
DELETE /api/assets/boxes/:id

POST   /api/assets/boxes/:id/deposit
POST   /api/assets/boxes/:id/withdraw
POST   /api/assets/boxes/:id/transfer

GET    /api/assets/history

GET    /api/funds
POST   /api/funds
GET    /api/funds/:id
PATCH  /api/funds/:id

POST   /api/funds/:id/contributions
POST   /api/funds/:id/withdrawals

POST   /api/funds/:id/invitations
POST   /api/invitations/:id/accept
POST   /api/invitations/:id/reject

POST   /api/funds/:id/members/:userId/remove

POST   /api/funds/:id/ownership-transfer
POST   /api/funds/:id/destroy

GET    /api/funds/:id/history
GET    /api/funds/:id/activities

GET    /api/profile
PATCH  /api/profile

GET    /api/prices
GET    /api/prices/:assetCode

GET    /api/admin/users
POST   /api/admin/users
PATCH  /api/admin/users/:id
POST   /api/admin/users/:id/reset-password
POST   /api/admin/users/:id/disable
POST   /api/admin/users/:id/enable

GET    /api/admin/users/:id/financial-report


Use cleaner REST naming if appropriate, but preserve responsibilities.

98. SERVER VALIDATION

Every mutation must validate server-side:

authentication

authorization

payload

asset

amount

precision

available quantity

membership

ownership

fund status

box existence

duplicate conditions

Never trust the frontend.

99. AUTHORIZATION MATRIX

USER

Can:

manage own profile

manage own boxes

create own transactions

create funds

participate in funds

contribute own assets

withdraw own shares

leave funds

OWNER

Can additionally:

edit fund metadata

manage fund boxes

invite members

remove members

change target

transfer ownership

destroy fund

MEMBER

Can:

contribute own available assets

withdraw own fund shares

leave fund

ADMIN

Can:

manage users

disable/enable users

reset passwords

view read-only financial reports

Admin must not directly modify user financial balances.

100. SEARCH

Universal user identifier search:

username / email / phone


One input.

Search results must reveal only information needed for identification.

Do not expose private profile data unnecessarily.

101. PERFORMANCE

Optimize for mobile.

Avoid:

duplicate API requests

unnecessary Servix requests

huge bundles

unnecessary rerenders

unbounded history queries

Use:

server pagination

caching

React Query where useful

Zustand for client view state

database indexes

price caching

102. OFFLINE CACHE

Cache:

app shell

static resources

previous dashboard read data where safe

latest known prices

last known fund read data

Never treat cached data as authoritative for mutations.

Show last update timestamps.

103. TESTING

Create tests for critical domain logic.

Must test:

Personal balance

available = totalOwned - allocated


Cannot over-withdraw

Cannot over-contribute

Cannot withdraw another member's share

Fund contribution

Fund withdrawal

Member removal

Member leaving

Owner leaving alone

Owner transfer

Fund destruction

Atomic rollback

Duplicate identifiers

Price conversion

Rial/Toman conversion

Price cache TTL

stale prices

disabled user login

104. DEVELOPMENT SEED

Create Admin:

username:
hossein

password:
۱۲۳۴

role:
ADMIN


Only if there are no existing users.

Hash password.

Never overwrite existing users.

Never create duplicates.

105. PROJECT DOCUMENTATION

Create:

/agent.md
/design-system.md

/docs/architecture.md
/docs/database.md
/docs/business-rules.md
/docs/api.md
/docs/valuation.md
/docs/pwa.md


106. AGENT.MD

agent.md must be comprehensive.

Include:

product philosophy

architecture

folder structure

business rules

financial invariants

ownership model

fund model

invitation model

price architecture

PriceProvider

Servix integration

caching

security

PWA

UI rules

forbidden shortcuts

transaction rules

testing rules

At the top:

IMPORTANT:

Read this file before modifying Fundbox.

Financial correctness has priority over UI convenience.

Never bypass domain services.

Never bypass database transactions.

Never trust client-side financial calculations or permissions.


107. DESIGN-SYSTEM.MD

Document the complete visual language:

typography

colors

spacing

radii

shadows

glass surfaces

3D SVG rules

charts

buttons

forms

cards

bottom navigation

desktop navigation

bottom sheets

dialogs

status colors

dark mode

light mode

responsive rules

accessibility

animations

108. FOLDER ARCHITECTURE

Use a clean architecture similar to:

src/
  app/
    (auth)/
    (dashboard)/
      assets/
      funds/
      profile/
      admin/
    api/

  components/
    ui/
    assets/
    funds/
    charts/
    navigation/
    profile/
    admin/
    pwa/

  hooks/

  stores/

  lib/
    validation/
    formatting/
    utils/

  server/
    services/
    repositories/
    providers/
    auth/
    db/
    validation/

  types/

  styles/

prisma/
  schema.prisma
  migrations/

public/

docs/

agent.md
design-system.md


Adapt the exact structure to modern Next.js App Router conventions if necessary.

109. DOMAIN SERVICES

Create dedicated server-side services:

AuthService
UserService
AssetBoxService
TransactionService
FundService
FundMembershipService
InvitationService
ValuationService
PriceService
AdminService


Do NOT put financial business logic directly inside:

React components

route handlers

API controllers

Route handlers should orchestrate and call services.

110. REPOSITORIES

Keep database queries isolated.

Examples:

UserRepository
PersonalBoxRepository
TransactionRepository
FundRepository
FundMemberRepository
FundBoxRepository
FundAllocationRepository
PriceSnapshotRepository


Do not query Prisma directly from UI.

111. PRICE PROVIDER SEPARATION

Business logic must depend on:

PriceProvider


NOT:

ServixPriceProvider


Only infrastructure/provider code should know Servix exists.

This allows future replacement with minimal changes.

112. CONFIGURATION

Use environment variables:

DATABASE_URL
SESSION_SECRET

SERVIX_API_KEY

PRICE_CACHE_TTL_SECONDS

INITIAL_ADMIN_USERNAME
INITIAL_ADMIN_PASSWORD


Provide:

.env.example


Never include actual secrets.

113. IMPORTANT SERVIX RULE

Servix is an implementation detail.

The application must still work if:

Servix


is replaced with:

Provider B


Only the provider adapter/configuration should need significant changes.

Do not allow Servix-specific fields to leak into domain models unnecessarily.

114. PRICE FAILURE

If Servix fails:

do not break the entire dashboard

use last known cached price if available

mark it stale

show the user a clear warning

do not fabricate a price

If no cached price exists:

Price unavailable


and valuation should clearly indicate unavailable data.

115. PRICE UPDATE POLICY

Default TTL:

2 hours


But make this configurable.

Do not create an architecture where changing:

2 hours


to:

4 hours


requires modifying many files.

One configuration value should control it.

116. FINANCIAL CORRECTNESS OVER UI

If there is ever a conflict between:

easy UI


and:

financial correctness


choose financial correctness.

The server is authoritative.

117. DO NOT OVERENGINEER

This is a personal project.

Do NOT introduce unnecessarily:

microservices

Kubernetes

Redis

Kafka

message queues

GraphQL

event buses

complex infrastructure

Keep it simple:

Next.js
SQLite
Prisma


with clean services.

118. DO NOT BUILD A MOCK

Do not create disconnected prototype screens.

Every page must use real data.

Every button must have real behavior.

Every financial mutation must use the real database.

Every valuation must use the real PriceProvider.

Every permission must be enforced on the server.

Every financial operation must be atomic.

119. IMPLEMENTATION PHASES

Build in this order.

Phase 1 — Foundation

Next.js

TypeScript

Tailwind

shadcn/ui

Prisma

SQLite

migrations

environment configuration

PWA

design system

Phase 2 — Authentication

User

Session

Login

Logout

Profile

Admin bootstrap

Phase 3 — Personal Assets

Toman Box

asset creation

deposit

withdrawal

history

sorting

deletion rules

Phase 4 — Pricing

PriceProvider

ServixPriceProvider

cache

stale handling

valuation service

Phase 5 — Dashboard

KPIs

Box cards

valuation selector

Pie/Donut chart

responsive design

Phase 6 — Funds

create fund

Toman Box

additional Boxes

target

cylinder chart

member system

Phase 7 — Fund Financial Operations

contribution

withdrawal

allocations

member removal

leave

owner transfer

destruction

Phase 8 — Invitations & History

invitations

financial history

activity history

filters

pagination

Phase 9 — Admin

user management

disable/enable

password reset

financial reports

asset configuration

Phase 10 — Polish

animations

responsive refinement

accessibility

offline UX

PWA installation

loading

empty states

errors

tests

120. FINAL PRODUCT REQUIREMENT

The final application should feel like:

A premium, modern, cute and elegant personal asset management app that happens to have very strong financial data integrity underneath.

It should be:

beautiful

fast

mobile-first

PWA-ready

offline-aware

RTL

Persian-first

secure

maintainable

self-hostable

The product name is:

Fundbox

Use the exact name:

Fundbox

Do not rename it.

121. MOST IMPORTANT BUSINESS SUMMARY

Remember these rules above everything else:

USER
 │
 ├── Personal Boxes
 │      │
 │      ├── Total Owned
 │      ├── Invested
 │      └── Available
 │
 └── Funds
        │
        ├── Fund A
        │      ├── Gold Box
        │      │     ├── User A share
        │      │     └── User B share
        │      │
        │      └── EUR Box
        │
        └── Fund B


Investing does NOT remove ownership.

It only moves quantity from:

AVAILABLE


to:

INVESTED


The user's:

TOTAL OWNED


remains unchanged.

Fund shares belong to specific members.

Every financial mutation is atomic.

Every historical transaction is immutable.

Every valuation is calculated through a replaceable PriceProvider.

Servix is only the initial provider.

The server is authoritative.

The UI is never trusted for financial correctness.

Build Fundbox as a real application, not a visual prototype.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/83ff22a1-eb0b-4deb-8eba-a9bbbf360d11).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
