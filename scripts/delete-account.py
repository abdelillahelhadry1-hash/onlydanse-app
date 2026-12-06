#!/usr/bin/env python3
"""Delete an OnlyDanse account and its personal data. Admin use only.

Usage: python3 scripts/delete-account.py someone@example.com [--yes]
Needs: SBP_TOKEN_FILE (Supabase access token, default /tmp/.sbp_token) and
.env.local with SUPABASE_SERVICE_ROLE_KEY (for deleting stored photos).
Without --yes it only prints what it would delete.
Deleting the sign-in user cascades to profile, roles, saved/going/follows,
prefs, claims and the studio/instructor/organizer pages the user owns.
Events and venues they created stay, with the creator link cleared.
This script also removes rows keyed only by email and the user's photos.
mailing_dancers is a view over profiles, so it empties when the user is deleted.
email_suppressions is kept on purpose so we never email someone who opted out.
"""
import json, os, re, sys, urllib.request

REF = "vegudvwjplqndskuyzqb"
email = sys.argv[1].strip().lower() if len(sys.argv) > 1 else ""
go = "--yes" in sys.argv
if not re.fullmatch(r"[^\s'\";]+@[^\s'\";]+", email):
    sys.exit("give one email address")
tok = open(os.environ.get("SBP_TOKEN_FILE", "/tmp/.sbp_token")).read().strip()
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
env = open(os.path.join(root, ".env.local")).read()
srv = re.search(r"SUPABASE_SERVICE_ROLE_KEY=(\S+)", env).group(1).strip("\"'")


def q(sql):
    r = urllib.request.Request(
        f"https://api.supabase.com/v1/projects/{REF}/database/query",
        json.dumps({"query": sql}).encode(),
        {"Authorization": "Bearer " + tok, "Content-Type": "application/json", "User-Agent": "curl/8"},
    )
    return json.load(urllib.request.urlopen(r))


def api(method, path, body=None):
    r = urllib.request.Request(
        f"https://{REF}.supabase.co{path}",
        json.dumps(body).encode() if body is not None else None,
        {"apikey": srv, "Authorization": "Bearer " + srv, "Content-Type": "application/json"},
        method=method,
    )
    return json.load(urllib.request.urlopen(r))


users = q(f"select id from auth.users where lower(email)='{email}'")
uid = users[0]["id"] if users else None
counts = q(f"""select
 (select count(*) from email_subscribers where lower(email)='{email}') subscribers,
 (select count(*) from email_log where lower(email)='{email}') email_log,
 (select count(*) from contact_messages where lower(email)='{email}') contact_messages""")[0]
photos = []
if uid:
    photos = api("POST", "/storage/v1/object/list/event-images", {"prefix": uid + "/", "limit": 1000})
    counts["owned_rows"] = q(f"""select
 (select count(*) from profiles where user_id='{uid}') profiles,
 (select count(*) from saved_events where user_id='{uid}') saved,
 (select count(*) from studios where user_id='{uid}') studios,
 (select count(*) from instructors where user_id='{uid}') instructors,
 (select count(*) from organizers where user_id='{uid}') organizers,
 (select count(*) from events where created_by='{uid}') events_kept""")[0]
counts["photos"] = len(photos)
print("user:", uid or "none", json.dumps(counts))
if not go:
    sys.exit("dry run, add --yes to delete")

if photos:
    api("DELETE", "/storage/v1/object/event-images", {"prefixes": [f"{uid}/{p['name']}" for p in photos]})
q(f"""delete from email_subscribers where lower(email)='{email}';
delete from email_log where lower(email)='{email}' {f"or user_id='{uid}'" if uid else ''};
delete from contact_messages where lower(email)='{email}';""")
if uid:
    q(f"delete from auth.users where id='{uid}'")
left = q(f"select (select count(*) from auth.users where lower(email)='{email}') users, (select count(*) from email_subscribers where lower(email)='{email}') subs")[0]
print("after:", json.dumps(left), "photos left:", len(api("POST", "/storage/v1/object/list/event-images", {"prefix": (uid or 'none') + "/", "limit": 1000})))
