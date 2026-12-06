import type { FastifyReply, FastifyRequest } from "fastify";
import { supabaseService } from "../supabaseServiceClient";
import { verifyAccessTokenLocally } from "./verifyAccessToken";

export interface AuthUser {
  id: string;
  email: string | null;
}

declare module "fastify" {
  interface FastifyRequest {
    authUser?: AuthUser;
  }
}

export async function requireAuth(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<AuthUser | null> {
  if (request.authUser) return request.authUser;

  const authHeader = request.headers.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;

  if (!token) {
    reply.status(401).send({ error: "인증이 필요합니다." });
    return null;
  }

  // 1) 로컬 JWKS 검증 — 네트워크 호출 없음 (~0.1ms). 정상 경로.
  const local = await verifyAccessTokenLocally(token);
  if (local) {
    request.authUser = local;
    return request.authUser;
  }

  // 2) 로컬 검증이 안 되는 토큰(레거시 서명 등)은 기존 서버 확인으로 폴백
  const { data, error } = await supabaseService.auth.getUser(token);
  const user = data?.user;
  if (error || !user) {
    reply.status(401).send({ error: "유효하지 않은 세션입니다." });
    return null;
  }

  request.authUser = {
    id: user.id,
    email: user.email ?? null,
  };
  return request.authUser;
}
