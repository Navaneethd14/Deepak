# Shared RSVP and wishes with Google Sheets

This makes RSVP submissions and non-empty wishes available to everyone who opens the invitation. The spreadsheet stays private to its owner; wish authors and messages appear publicly on the invitation.

## 1. Create a spreadsheet

Create a blank Google Sheet. Its owner is the only person who can view the full RSVP sheet.

## 2. Add the Apps Script

1. In the sheet, open **Extensions > Apps Script**.
2. Replace the sample code with all the contents of `Code.gs` from this folder.
3. Save the project.

## 3. Deploy the web app

1. Choose **Deploy > New deployment** and select **Web app**.
2. Set **Execute as** to **Me** and **Who has access** to **Anyone**.
3. Deploy and authorize the script to write to the spreadsheet.
4. Copy the web app URL ending in `/exec`.

The endpoint must be public because the static invitation sends requests directly from guests' browsers. Do not put private information in wishes; anyone who can open the invitation can read them.

## 4. Connect the frontend

In `frontend/js/config.js`, set `googleSheetsEndpoint` to the URL from step 3:

```js
googleSheetsEndpoint: "https://script.google.com/macros/s/DEPLOYMENT_ID/exec",
```

Commit and publish the updated frontend. When the setting is blank, the invitation continues using the FastAPI API configured by `apiBaseUrl`.

## 5. Verify

Open the `/exec` URL in a browser; it should return a small JSON health response. Submit a test RSVP from the published invitation, confirm the new row in the spreadsheet, then remove the test row if desired. Submit a wish and open the invitation in another browser/device to confirm it appears there too.

Apps Script's cross-origin POST response is opaque to browsers, so the page cannot inspect a server-side error response. Check the spreadsheet after the first real test submission and review Apps Script's **Executions** page if a row is missing. The script uses a request ID to avoid duplicate rows on an automatic retry.

## Data behavior

- Every RSVP is stored in the owner's sheet; attendance is recorded as Yes or No.
- Only non-empty wishes are returned to the public invitation, newest first, capped at 30.
- Like selections remain in each visitor's browser and are not shared counts.
- Anyone can submit through the public endpoint. The script validates values and text lengths, but this lightweight setup is not fully spam-proof.
