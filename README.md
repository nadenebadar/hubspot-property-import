# HubSpot Property Importer

A Node.js script for bulk creating HubSpot CRM properties from an Excel spreadsheet using the HubSpot CRM Properties API.

## Features

- Bulk create custom properties from an Excel (.xlsx) file
- Supports multiple CRM objects (Contacts, Companies, Deals, Tickets, Custom Objects)
- Automatically skips existing properties
- Creates enumeration properties (Dropdown, Radio, Checkbox)
- Supports calculation properties
- Supports unique value properties
- Handles API rate limits with concurrent processing
- Retries transient API failures automatically
- Displays a summary of created, skipped, and failed properties

---

## Requirements

- Node.js 18+
- HubSpot Private App or Developer App Service Key
- CRM Properties write permissions

Required scopes:

- `crm.schemas.custom.write`
- `crm.schemas.custom.read`
- `crm.objects.schemas.write`
- `crm.objects.schemas.read`

---

## Installation

Clone the repository:

```bash
git clone <repository-url>
cd hubspot-property-importer
```

Install dependencies:

```bash
npm install
```

or

```bash
npm install @hubspot/api-client dotenv xlsx
```

---

## Configuration

Create a `.env` file:

```env
HUBSPOT_ACCESS_TOKEN=your_access_token_or_service_key
```

---

## Spreadsheet Format

Save the spreadsheet as **properties.xlsx**.

| Column | Required | Description |
|---------|----------|-------------|
| objectType | ✓ | CRM object type or object type ID |
| groupName | ✓ | Property group internal name |
| label | ✓ | Property label |
| internalName | ✓ | Internal property name |
| fieldType | ✓ | HubSpot field type |
| type | ✓ | HubSpot property type |
| description | | Property description |
| options | | Enumeration options separated by `/` |
| readOnly | | Metadata only (`Yes`/`No`) |
| formula | | Calculation formula |
| externalOptions | | `TRUE` or `FALSE` |
| referencedObjectType | | Example: `OWNER` |
| hasUniqueValue | | `TRUE` or `FALSE` |

Example:

| objectType | groupName | label | internalName | fieldType | type | options |
|------------|-----------|-------|--------------|-----------|------|---------|
| contacts | contactinformation | Creator Type | creator_type | select | enumeration | Solo / Team-run / MCN |

---

## Supported Field Types

| fieldType | Description |
|------------|------------|
| text | Single line text |
| textarea | Multi-line text |
| number | Number |
| select | Dropdown |
| radio | Radio buttons |
| checkbox | Multiple checkboxes |
| booleancheckbox | Boolean |
| date | Date picker |
| file | File |
| html | HTML |

---

## Enumeration Options

Use `/` to separate values.

Example:

```
Solo / Team-run / MCN
```

Automatically becomes:

```json
[
  {
    "label": "Solo",
    "value": "Solo"
  },
  {
    "label": "Team-run",
    "value": "Team-run"
  },
  {
    "label": "MCN",
    "value": "MCN"
  }
]
```

---

## Calculation Properties

If the **formula** column contains a value, it will be sent as:

```json
{
  "calculationFormula": "<formula>"
}
```

Leave the column empty for normal properties.

---

## Unique Value Properties

If **hasUniqueValue** is `TRUE`, the property will be created with:

```json
{
  "hasUniqueValue": true
}
```

> **Note:** HubSpot does not allow recreating a property as unique if the same internal name previously existed as a non-unique property. Use a different internal name (for example, `promo_code_v1`) if this occurs.

---

## External Options

For supported external option properties:

- Set **externalOptions** to `TRUE`
- Set **referencedObjectType** (for example, `OWNER`)

> **Note:** Some external option property types cannot be created through the CRM Properties API and may require manual creation in HubSpot.

---

## Running the Script

```bash
node create-properties.js
```

---

## Example Output

```text
✅ Created: creator_type
✅ Created: total_amount
⏭ Exists: email_type
❌ Failed: approver

======================
Import Complete
======================
Created : 98
Skipped : 4
Failed  : 2
```

---

## Error Handling

The script:

- Checks if a property already exists
- Retries temporary API failures
- Continues processing when one property fails
- Logs the HubSpot API response for debugging

---

## Notes

- Property groups must already exist.
- Enumeration properties require options unless using a supported external option type.
- Custom Owner/User picker properties may not be supported by the CRM Properties API.
- `readOnly` is included as spreadsheet metadata only. The API does not support creating custom properties as read-only.

---

## License

MIT