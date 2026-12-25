import { useState, useCallback, useEffect, useRef } from 'react';
import { supabase } from './supabase';
import type { ReportedItem, User, ItemStatus, MatchQuality, ChatMessage, ItemType } from './types';
import type { DbClaim } from './types-db';

const ALLOWED_DOMAIN = '@svecw.edu.in';

function isCollegeEmail(email: string) {
  return email.toLowerCase().endsWith(ALLOWED_DOMAIN);
}

export function useStore() {
  const [items, setItems] = useState<ReportedItem[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const claimsCache = useRef<DbClaim[]>([]);

  // --- session bootstrap + refresh loop ---
  useEffect(() => {
    let cancelled = false;

    async function init() {
      const { data: sessionData } = await supabase.auth.getSession();
      if (cancelled) return;

      if (sessionData.session?.user) {
        const u = sessionData.session.user;
        setCurrentUser({
          id: u.id,
          email: u.email ?? '',
          name: (u.user_metadata?.name as string) || u.email?.split('@')[0] || 'User',
        });
        await reloadAll(u.id);
      }
      if (!cancelled) setAuthReady(true);
    }

    init();

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      (async () => {
        if (event === 'SIGNED_OUT') {
          setCurrentUser(null);
          setItems([]);
          setMessages([]);
        } else if (session?.user) {
          const u = session.user;
          setCurrentUser({
            id: u.id,
            email: u.email ?? '',
            name: (u.user_metadata?.name as string) || u.email?.split('@')[0] || 'User',
          });
          await reloadAll(u.id);
        }
      })();
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- data loading ---
  async function reloadAll(userId: string | null) {
    const { data: itemsData, error: itemsErr } = await supabase
      .from('items')
      .select('*')
      .order('created_at', { ascending: false });
    if (itemsErr) {
      setAuthError(itemsErr.message);
      return;
    }

    // Claims visible to me (RLS filters to poster/claimant)
    const { data: claimsData, error: claimsErr } = await supabase
      .from('claims')
      .select('*');
    if (claimsErr) {
      setAuthError(claimsErr.message);
      return;
    }
    claimsCache.current = claimsData ?? [];

    // Messages for those claims
    let msgs: ChatMessage[] = [];
    if (claimsData && claimsData.length > 0) {
      const { data: msgData, error: msgErr } = await supabase
        .from('chat_messages')
        .select('*')
        .in('claim_id', claimsData.map((c) => c.id))
        .order('created_at', { ascending: true });
      if (!msgErr && msgData) {
        msgs = msgData.map((m) => ({
          id: m.id,
          itemId: m.claim_id,
          sender: m.sender_name,
          text: m.text,
          createdAt: new Date(m.created_at).getTime(),
        }));
      }
    }

    setMessages(msgs);
    setItems(
      (itemsData ?? []).map((row) => {
        const myClaim = claimsData?.find(
          (c) => c.item_id === row.id && c.claimant_id === userId,
        );
        const anyClaim = claimsData?.find((c) => c.item_id === row.id);
        return {
          id: row.id,
          type: row.type as ItemType,
          name: row.name,
          location: row.location,
          date: row.date,
          photo: row.photo,
          privateDetail: row.private_detail,
          status: row.status as ItemStatus,
          claimText: anyClaim?.claim_text ?? null,
          claimantName: anyClaim?.claimant_name ?? null,
          claimantId: anyClaim?.claimant_id ?? null,
          matchQuality: anyClaim?.match_quality ?? null,
          reportedBy: row.reported_by,
          reporterId: row.reporter_id,
          claimId: anyClaim?.id ?? null,
          createdAt: new Date(row.created_at).getTime(),
        };
      }),
    );
  }

  // --- auth ---
  const register = useCallback(
    async (email: string, name: string, password: string): Promise<string | null> => {
      if (!isCollegeEmail(email)) {
        return `Only ${ALLOWED_DOMAIN} email addresses can register.`;
      }
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name } },
      });
      if (error) return error.message;
      // Email confirmation is off, so a session is created immediately.
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session?.user) {
        const u = sessionData.session.user;
        setCurrentUser({
          id: u.id,
          email: u.email ?? '',
          name: (u.user_metadata?.name as string) || name,
        });
        await reloadAll(u.id);
      }
      return null;
    },
    [],
  );

  const login = useCallback(
    async (email: string, password: string): Promise<string | null> => {
      if (!isCollegeEmail(email)) {
        return `Only ${ALLOWED_DOMAIN} email addresses can log in.`;
      }
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return error.message;
      return null;
    },
    [],
  );

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setCurrentUser(null);
    setItems([]);
    setMessages([]);
  }, []);

  // --- items ---
  const addItem = useCallback(
    async (
      item: Omit<ReportedItem, 'id' | 'createdAt' | 'status' | 'claimText' | 'claimantName' | 'claimantId' | 'matchQuality' | 'reportedBy' | 'reporterId' | 'claimId'>,
    ) => {
      if (!currentUser) throw new Error('Not signed in');
      const { data, error } = await supabase
        .from('items')
        .insert({
          reporter_id: currentUser.id,
          type: item.type,
          name: item.name,
          location: item.location,
          date: item.date,
          photo: item.photo,
          private_detail: item.privateDetail,
          reported_by: currentUser.name,
        })
        .select()
        .single();
      if (error) throw new Error(error.message);
      const created: ReportedItem = {
        id: data.id,
        type: data.type as ItemType,
        name: data.name,
        location: data.location,
        date: data.date,
        photo: data.photo,
        privateDetail: data.private_detail,
        status: data.status as ItemStatus,
        claimText: null,
        claimantName: null,
        claimantId: null,
        matchQuality: null,
        reportedBy: data.reported_by,
        reporterId: data.reporter_id,
        claimId: null,
        createdAt: new Date(data.created_at).getTime(),
      };
      setItems((prev) => [created, ...prev]);
      return created;
    },
    [currentUser],
  );

  const deleteItem = useCallback(
    async (itemId: string) => {
      const { error } = await supabase.from('items').delete().eq('id', itemId);
      if (error) throw new Error(error.message);
      setItems((prev) => prev.filter((item) => item.id !== itemId));
      setMessages((prev) => {
        const claimIds = claimsCache.current
          .filter((c) => c.item_id === itemId)
          .map((c) => c.id);
        return prev.filter((msg) => !claimIds.includes(msg.itemId));
      });
    },
    [],
  );

  // --- claims ---
  const submitClaim = useCallback(
    async (itemId: string, claimText: string, claimantName: string) => {
      if (!currentUser) throw new Error('Not signed in');
      const { data, error } = await supabase
        .from('claims')
        .insert({
          item_id: itemId,
          claimant_id: currentUser.id,
          claimant_name: claimantName,
          claim_text: claimText,
        })
        .select()
        .single();
      if (error) throw new Error(error.message);

      // Flip the item to pending
      await supabase.from('items').update({ status: 'pending' }).eq('id', itemId);

      claimsCache.current = [...claimsCache.current, data];
      setItems((prev) =>
        prev.map((it) =>
          it.id === itemId
            ? {
                ...it,
                status: 'pending' as ItemStatus,
                claimText: data.claim_text,
                claimantName: data.claimant_name,
                claimantId: data.claimant_id,
                matchQuality: 'unsure' as MatchQuality,
                claimId: data.id,
              }
            : it,
        ),
      );
    },
    [currentUser],
  );

  const approveClaim = useCallback(async (itemId: string) => {
    const claim = claimsCache.current.find((c) => c.item_id === itemId);
    if (!claim) return;
    await supabase.from('claims').update({ status: 'approved' }).eq('id', claim.id);
    await supabase.from('items').update({ status: 'approved' }).eq('id', itemId);
    claimsCache.current = claimsCache.current.map((c) =>
      c.id === claim.id ? { ...c, status: 'approved' as const } : c,
    );
    setItems((prev) =>
      prev.map((it) => (it.id === itemId ? { ...it, status: 'approved' as ItemStatus } : it)),
    );
  }, []);

  const rejectClaim = useCallback(async (itemId: string) => {
    const claim = claimsCache.current.find((c) => c.item_id === itemId);
    if (!claim) return;
    await supabase.from('claims').update({ status: 'rejected' }).eq('id', claim.id);
    await supabase.from('items').update({ status: 'open' }).eq('id', itemId);
    claimsCache.current = claimsCache.current.filter((c) => c.id !== claim.id);
    setItems((prev) =>
      prev.map((it) =>
        it.id === itemId
          ? { ...it, status: 'open' as ItemStatus, claimText: null, claimantName: null, claimantId: null, matchQuality: null, claimId: null }
          : it,
      ),
    );
  }, []);

  const markReturned = useCallback(
    async (itemId: string) => {
      // Once returned, the case is closed: remove the item and its chat messages
      await deleteItem(itemId);
    },
    [deleteItem],
  );

  const setMatchQuality = useCallback(async (itemId: string, quality: MatchQuality) => {
    const claim = claimsCache.current.find((c) => c.item_id === itemId);
    if (!claim) return;
    await supabase.from('claims').update({ match_quality: quality }).eq('id', claim.id);
    claimsCache.current = claimsCache.current.map((c) =>
      c.id === claim.id ? { ...c, match_quality: quality } : c,
    );
    setItems((prev) =>
      prev.map((it) => (it.id === itemId ? { ...it, matchQuality: quality } : it)),
    );
  }, []);

  // --- chat ---
  const sendMessage = useCallback(
    async (itemId: string, sender: string, text: string) => {
      if (!currentUser) throw new Error('Not signed in');
      const claim = claimsCache.current.find((c) => c.item_id === itemId);
      if (!claim) throw new Error('No claim found for this chat');
      const { data, error } = await supabase
        .from('chat_messages')
        .insert({
          claim_id: claim.id,
          sender_id: currentUser.id,
          sender_name: sender,
          text,
        })
        .select()
        .single();
      if (error) throw new Error(error.message);
      setMessages((prev) => [
        ...prev,
        {
          id: data.id,
          itemId,
          sender: data.sender_name,
          text: data.text,
          createdAt: new Date(data.created_at).getTime(),
        },
      ]);
    },
    [currentUser],
  );

  return {
    items,
    messages,
    currentUser,
    authReady,
    authError,
    register,
    login,
    logout,
    addItem,
    submitClaim,
    approveClaim,
    rejectClaim,
    markReturned,
    setMatchQuality,
    sendMessage,
    deleteItem,
  };
}

export type Store = ReturnType<typeof useStore>;
