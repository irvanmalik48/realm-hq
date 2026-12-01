import {
  createMongoAbility,
  type MongoAbility,
  type RawRuleOf,
} from "@casl/ability";

// HQ's permissions are CASL rules compiled by realm-api (which also enforces them on
// every call). Legacy scopes such as "posts:write" map to API subjects exactly as
// realm-api maps them: action "write" on "api:posts"; "posts:*" is "manage" on
// "api:posts"; "*" is "manage" on "all".

export type HQAbility = MongoAbility;
type HQRule = RawRuleOf<HQAbility>;

export function buildAbility(rules: unknown[]): HQAbility {
  try {
    return createMongoAbility(rules as HQRule[]);
  } catch {
    return createMongoAbility([]);
  }
}

export function scopeToRule(scope: string): [action: string, subject: string] {
  if (scope === "*") return ["manage", "all"];
  const [resource, action] = scope.split(":", 2);
  if (!action || action === "*") return ["manage", `api:${resource}`];
  return [action, `api:${resource}`];
}

export function canScope(ability: HQAbility, scope: string): boolean {
  const [action, subject] = scopeToRule(scope);
  return ability.can(action, subject);
}

/** HQ is for staff: anyone granted HQ itself or any API capability may enter. */
export function canAccessHQ(ability: HQAbility): boolean {
  if (ability.can("access", "hq:App")) return true;
  return ability.rules.some((rule) => {
    if (rule.inverted) return false;
    const subjects = Array.isArray(rule.subject)
      ? rule.subject
      : [rule.subject ?? "all"];
    return subjects.some(
      (s) => typeof s === "string" && (s === "all" || s.startsWith("api:")),
    );
  });
}
