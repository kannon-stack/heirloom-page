CREATE TABLE rsvps (
  id integer PRIMARY KEY,
  slug text NOT NULL,
  name text NOT NULL,
  email text NOT NULL,
  attending integer NOT NULL,
  party_size integer NOT NULL,
  note text,
  created_at text NOT NULL,
  UNIQUE (slug, email)
);

CREATE TABLE guestbook (
  id integer PRIMARY KEY,
  slug text NOT NULL,
  name text NOT NULL,
  message text NOT NULL,
  created_at text NOT NULL
);
CREATE INDEX guestbook_slug ON guestbook (slug, id);

CREATE TABLE leads (
  id integer PRIMARY KEY,
  kind text NOT NULL,
  name text NOT NULL,
  email text NOT NULL,
  payload text,
  created_at text NOT NULL
);
