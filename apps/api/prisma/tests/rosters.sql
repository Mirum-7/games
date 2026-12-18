BEGIN;

INSERT INTO "Room" (id, code, "lobbyId") VALUES ('home', 'ABC123', 'first'), ('away', 'DEF456', 'second');
INSERT INTO "Guest" (id) VALUES ('a'), ('b'), ('c'), ('d'), ('e');
INSERT INTO "RoomMember" ("roomId", id, "identityId") VALUES
  ('home', 'a', 'a'), ('home', 'b', 'b'), ('home', 'c', 'c'),
  ('home', 'd', 'd'), ('away', 'e', 'e');

INSERT INTO "Match" (id, "roomId", "gameId", settings, state, "stateVersion", status, "endedAt") VALUES
  ('one', 'home', 'words', '{"hidden":true}', '{"places":[1,2,3]}', 1, 'FINISHED', now()),
  ('two', 'home', 'fixture', '{"limit":5}', '{"turn":2}', 2, 'LIVE', NULL);
INSERT INTO "MatchPlayer" ("roomId", "matchId", "memberId") VALUES
  ('home', 'one', 'a'), ('home', 'one', 'b'), ('home', 'one', 'c'),
  ('home', 'two', 'a'), ('home', 'two', 'b'), ('home', 'two', 'd');


DO $$
DECLARE
  matches jsonb;
BEGIN
  SELECT jsonb_agg(jsonb_build_array(m."gameId", m.settings, m.state, m."stateVersion",
    ARRAY(SELECT "memberId" FROM "MatchPlayer" WHERE "matchId" = m.id ORDER BY "memberId")
  ) ORDER BY m.id) INTO matches
  FROM "Match" m WHERE m."roomId" = 'home';

  IF matches IS DISTINCT FROM '[
    ["words", {"hidden":true}, {"places":[1,2,3]}, 1, ["a","b","c"]],
    ["fixture", {"limit":5}, {"turn":2}, 2, ["a","b","d"]]
  ]'::jsonb THEN
    RAISE EXCEPTION 'Unexpected match history: %', matches;
  END IF;

  BEGIN
    INSERT INTO "MatchPlayer" ("roomId", "matchId", "memberId") VALUES ('home', 'two', 'e');
    SET CONSTRAINTS "MatchPlayer_roomId_memberId_fkey" IMMEDIATE;
    RAISE EXCEPTION 'Accepted a member from another room';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;

  BEGIN
    INSERT INTO "MatchPlayer" ("roomId", "matchId", "memberId") VALUES ('away', 'two', 'e');
    RAISE EXCEPTION 'Accepted a match from another room';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;

  BEGIN
    UPDATE "Match" SET status = 'LIVE', "endedAt" = NULL WHERE id = 'one';
    RAISE EXCEPTION 'Accepted two live matches in one room';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;

  DELETE FROM "Room" WHERE id = 'home';
  SET CONSTRAINTS "MatchPlayer_roomId_memberId_fkey" IMMEDIATE;
  IF EXISTS (SELECT FROM "Match" WHERE "roomId" = 'home')
    OR EXISTS (SELECT FROM "MatchPlayer" WHERE "roomId" = 'home')
    OR EXISTS (SELECT FROM "RoomMember" WHERE "roomId" = 'home')
    OR NOT EXISTS (SELECT FROM "RoomMember" WHERE "roomId" = 'away' AND id = 'e')
    OR (SELECT count(*) FROM "Guest") <> 5 THEN
    RAISE EXCEPTION 'Room deletion failed to isolate room-owned data';
  END IF;
END $$;

ROLLBACK;
