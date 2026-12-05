-- Misheppnaðar innskráningartilraunir, notaðar til að loka á þann sem giskar á lykilorð.
CREATE TABLE login_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ip TEXT NOT NULL,
  at INTEGER NOT NULL -- millisekúndur (Date.now())
);
CREATE INDEX idx_login_attempts_ip ON login_attempts(ip, at);
CREATE INDEX idx_login_attempts_at ON login_attempts(at);
