// Lua keeps idempotency checks, tenant quota checks, agent daily-limit checks, and deduction atomic.
export const quotaDeductLua = `
local remainingKey = KEYS[1]
local usedKey = KEYS[2]
local agentDailyUsedKey = KEYS[3]
local agentDailyLimitKey = KEYS[4]
local requestRecordKey = KEYS[5]

local requestId = ARGV[1]
local amount = tonumber(ARGV[2])
local defaultDailyLimit = tonumber(ARGV[3])
local recordTtlSeconds = tonumber(ARGV[4])
local dailyTtlSeconds = tonumber(ARGV[5])

if redis.call('EXISTS', requestRecordKey) == 1 then
  local remaining = tonumber(redis.call('GET', remainingKey) or '0')
  local used = tonumber(redis.call('GET', usedKey) or '0')
  local agentDailyUsed = tonumber(redis.call('GET', agentDailyUsedKey) or '0')
  return {'DUPLICATE', remaining, used, agentDailyUsed}
end

local remaining = tonumber(redis.call('GET', remainingKey) or '0')
if remaining < amount then
  return {'INSUFFICIENT_QUOTA', remaining, tonumber(redis.call('GET', usedKey) or '0'), tonumber(redis.call('GET', agentDailyUsedKey) or '0')}
end

local agentDailyLimit = tonumber(redis.call('GET', agentDailyLimitKey) or tostring(defaultDailyLimit))
local agentDailyUsed = tonumber(redis.call('GET', agentDailyUsedKey) or '0')
if agentDailyUsed + amount > agentDailyLimit then
  return {'AGENT_DAILY_LIMIT_EXCEEDED', remaining, tonumber(redis.call('GET', usedKey) or '0'), agentDailyUsed}
end

remaining = redis.call('DECRBY', remainingKey, amount)
local used = redis.call('INCRBY', usedKey, amount)
agentDailyUsed = redis.call('INCRBY', agentDailyUsedKey, amount)
redis.call('SET', requestRecordKey, requestId, 'EX', recordTtlSeconds)
redis.call('EXPIRE', agentDailyUsedKey, dailyTtlSeconds)

return {'SUCCESS', remaining, used, agentDailyUsed}
`;

