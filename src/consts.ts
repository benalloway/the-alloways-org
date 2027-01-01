// Giving URLs and progress figures. All rendered wording lives in
// src/content/site.json and src/content/letters/*.md.
export const GIVE_URL =
	"https://mapsglobal.alignlearning.app/student_binders/6b1617f8a745a600028873e9/contributions/new";

// Paste the monthly giving link here when it is ready; the Give monthly
// button is hidden while this is empty.
export const GIVE_MONTHLY_URL = "";

export const MAPS_URL = "https://mapsglobal.org";

// Flip to true once the email provider is wired up in /api/subscribe (#24).
// Hides the Subscribe nav link, letter signup block, and footer link while false.
export const NEWSLETTER_ENABLED = true;

// EmailOctopus list ("Audience") that receives signups (not secret). API key
// lives in the EMAILOCTOPUS_API_KEY Workers secret — never commit it.
export const EMAILOCTOPUS_LIST_ID = "df2ef80e-048e-11f2-a0aa-136fd078c276";

// Progress tracker inputs — update AMOUNT_RAISED as gifts come in.
export const FUNDRAISING_GOAL = 10000; // Tuition and daycare goal
export const AMOUNT_RAISED = 1900; // Gifts raised
export const TUITION_AMOUNT = 6700; // Milestone (first-semester tuition)
