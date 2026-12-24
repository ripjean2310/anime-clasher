--!strict
-- ANIME CLASH Roblox vertical slice. Server-authoritative prototype.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Debris = game:GetService("Debris")
local TweenService = game:GetService("TweenService")

local Config = require(ReplicatedStorage:WaitForChild("AnimeClashConfig"))
local remote = ReplicatedStorage:FindFirstChild("AnimeClashRemote") :: RemoteEvent?
if not remote then
	remote = Instance.new("RemoteEvent")
	remote.Name = "AnimeClashRemote"
	remote.Parent = ReplicatedStorage
end

local player: Player? = nil
local fighters: {[string]: any} = {}
local controlled: any = nil
local opponent: any = nil
local roundState = "Selection"
local roundEndsAt = 0
local clashState: any = nil
local lastHud = 0
local aiThinkAt = 0

local function now(): number return workspace:GetServerTimeNow() end
local function rootOf(f: any): BasePart? return f and f.Model and f.Model:FindFirstChild("HumanoidRootPart") end
local function humanoidOf(f: any): Humanoid? return f and f.Model and f.Model:FindFirstChildOfClass("Humanoid") end
local function alive(f: any): boolean return f ~= nil and f.Health > 0 and f.Model ~= nil and f.Model.Parent ~= nil end
local function face(a: any, b: any)
	local ar, br = rootOf(a), rootOf(b)
	if ar and br then ar.CFrame = CFrame.lookAt(ar.Position, Vector3.new(br.Position.X, ar.Position.Y, br.Position.Z)) end
end

local function effect(position: Vector3, color: Color3, size: number, duration: number)
	local orb = Instance.new("Part")
	orb.Shape = Enum.PartType.Ball
	orb.Material = Enum.Material.Neon
	orb.Color = color
	orb.Anchored = true
	orb.CanCollide = false
	orb.CanTouch = false
	orb.CanQuery = false
	orb.Transparency = 0.2
	orb.Size = Vector3.one * size
	orb.CFrame = CFrame.new(position)
	orb.Parent = workspace
	TweenService:Create(orb, TweenInfo.new(duration, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), {
		Size = Vector3.one * size * 2.8, Transparency = 1
	}):Play()
	Debris:AddItem(orb, duration + 0.1)
end

local function sendState()
	if not player then return end
	local timeLeft = math.max(0, math.ceil(roundEndsAt - now()))
	local function pack(f: any)
		if not f then return nil end
		return {Name = f.Name, Health = f.Health, Energy = f.Energy, Posture = f.Posture}
	end
	remote:FireClient(player, "HUD", {
		State = roundState, Time = timeLeft, Player = pack(controlled), Enemy = pack(opponent),
		Clash = clashState and {Ends = clashState.Ends, Score = clashState.PlayerScore} or nil
	})
end

local function applyAppearance(model: Model, name: string)
	local def = Config.Fighters[name]
	for _, item in ipairs(model:GetDescendants()) do
		if item:IsA("BasePart") and item.Name ~= "HumanoidRootPart" then
			item.Color = def.Color
			item.Material = Enum.Material.SmoothPlastic
		end
	end
	local highlight = Instance.new("Highlight")
	highlight.Name = "AnimeClashAura"
	highlight.FillColor = def.Color
	highlight.OutlineColor = def.Accent
	highlight.FillTransparency = 0.76
	highlight.OutlineTransparency = 0.12
	highlight.Parent = model
	local root = model:FindFirstChild("HumanoidRootPart") :: BasePart?
	if root then
		local att = Instance.new("Attachment")
		att.Name = "AuraAttachment"
		att.Parent = root
		local particles = Instance.new("ParticleEmitter")
		particles.Name = "TemporaryCursedAura"
		particles.Texture = "rbxasset://textures/particles/sparkles_main.dds"
		particles.Color = ColorSequence.new(def.Accent, def.Color)
		particles.Rate = 10
		particles.Lifetime = NumberRange.new(0.35, 0.8)
		particles.Speed = NumberRange.new(1, 3)
		particles.SpreadAngle = Vector2.new(180, 180)
		particles.Size = NumberSequence.new({NumberSequenceKeypoint.new(0, 0.18), NumberSequenceKeypoint.new(1, 0)})
		particles.Parent = att
	end
end

local function makeFighter(name: string, position: Vector3, isAI: boolean)
	local description = Instance.new("HumanoidDescription")
	local ok, modelOrError = pcall(function()
		return Players:CreateHumanoidModelFromDescriptionAsync(description, Enum.HumanoidRigType.R15)
	end)
	description:Destroy()
	if not ok or not modelOrError then
		warn("[ANIME CLASH] R15 rig creation failed:", modelOrError)
		return nil
	end
	local model = modelOrError :: Model
	model.Name = name .. (isAI and "_CPU" or "_Player")
	model.Parent = workspace
	model:PivotTo(CFrame.new(position))
	applyAppearance(model, name)
	local hum = model:FindFirstChildOfClass("Humanoid")
	if hum then
		hum.MaxHealth = Config.MaxHealth
		hum.Health = Config.MaxHealth
		hum.WalkSpeed = 0
		hum.JumpPower = 0
		hum.DisplayName = Config.Fighters[name].DisplayName
		hum.BreakJointsOnDeath = false
	end
	return {
		Name = name, Model = model, Health = Config.MaxHealth, Energy = Config.MaxEnergy,
		Posture = Config.MaxPosture, IsAI = isAI, Cooldowns = {}, Combo = 0, ComboUntil = 0,
		StunUntil = 0, InvulnerableUntil = 0, DashReadyAt = 0, Guarding = false,
		ParryUntil = 0, DomainAt = 0, DomainUntil = 0, LastAction = 0,
	}
end

local function endRound(winner: any?)
	if roundState == "Result" then return end
	roundState = "Result"
	clashState = nil
	if player then
		remote:FireClient(player, "Result", winner and (winner == controlled and "VICTORY" or "DEFEAT") or "DRAW")
	end
	sendState()
end

local function damage(attacker: any, defender: any, amount: number, kind: string, knockback: number?)
	if not alive(attacker) or not alive(defender) or roundState ~= "Fight" then return end
	if now() < (defender.InvulnerableUntil or 0) then return end
	local ar, dr = rootOf(attacker), rootOf(defender)
	if not ar or not dr then return end
	local delta = ar.Position - dr.Position
	local distance = delta.Magnitude
	local facing = dr.CFrame.LookVector:Dot(delta.Unit)
	local frontal = facing > 0.15

	if defender.Guarding and frontal then
		if now() <= defender.ParryUntil then
			defender.Energy = math.min(Config.MaxEnergy, defender.Energy + 16)
			attacker.StunUntil = now() + 0.85
			effect(dr.Position + Vector3.new(0, 2, 0), Color3.fromRGB(255, 245, 180), 4, 0.25)
			if player then remote:FireClient(player, "Notice", "PERFECT PARRY") end
			return
		end
		local blocked = math.min(defender.Posture, amount * 0.72)
		defender.Posture -= blocked
		defender.Energy = math.min(Config.MaxEnergy, defender.Energy + 2)
		if defender.Posture <= 0 then
			defender.Posture = 0
			defender.Guarding = false
			defender.StunUntil = now() + 1.35
			effect(dr.Position, Color3.fromRGB(255, 90, 70), 5, 0.35)
			if player then remote:FireClient(player, "Notice", "GUARD BREAK") end
		else
			effect(dr.Position, Color3.fromRGB(170, 210, 255), 2.5, 0.18)
		end
		return
	end

	defender.Health = math.max(0, defender.Health - amount)
	local hum = humanoidOf(defender)
	if hum then hum.Health = defender.Health end
	defender.StunUntil = math.max(defender.StunUntil, now() + (kind == "heavy" and 0.6 or 0.28))
	if knockback and knockback > 0 then
		dr.AssemblyLinearVelocity = delta.Unit * knockback + Vector3.new(0, 3, 0)
	end
	effect(dr.Position + Vector3.new(0, 2, 0), kind == "slash" and Color3.fromRGB(255, 80, 90) or Color3.fromRGB(210, 235, 255), kind == "heavy" and 5 or 2.5, 0.22)
	if defender.Health <= 0 then endRound(attacker) end
end

local function canAct(f: any, cost: number, cooldown: number, key: string): boolean
	if not alive(f) or roundState ~= "Fight" or now() < f.StunUntil then return false end
	if (f.Cooldowns[key] or 0) > now() or f.Energy < cost then return false end
	f.Energy -= cost
	f.Cooldowns[key] = now() + cooldown
	return true
end

local function inRange(a: any, b: any, range: number): boolean
	local ar, br = rootOf(a), rootOf(b)
	return ar ~= nil and br ~= nil and (ar.Position - br.Position).Magnitude <= range
end

local function melee(f: any, target: any, move: string)
	local ar, br = rootOf(f), rootOf(target)
	if not ar or not br then return end
	face(f, target)
	if move == "Light" then
		if not canAct(f, 0, 0.24, "Light") then return end
		f.Combo = now() < f.ComboUntil and (f.Combo % 3) + 1 or 1
		f.ComboUntil = now() + 1.1
		if inRange(f, target, 8) then damage(f, target, ({42, 48, 68})[f.Combo], "light", 8) end
	elseif move == "Cleave" then
		local def = Config.Fighters[f.Name].Moves.Cleave
		if not canAct(f, def.Cost, def.Cooldown, move) then return end
		if inRange(f, target, def.Range) then damage(f, target, def.Damage, "heavy", 17) end
		effect(ar.Position + ar.CFrame.LookVector * 4, Config.Fighters[f.Name].Accent, 4, 0.25)
	end
end

local function projectile(f: any, target: any, move: string)
	local def = Config.Fighters[f.Name].Moves[move]
	if not def or not canAct(f, def.Cost, def.Cooldown, move) then return end
	local ar, br = rootOf(f), rootOf(target)
	if not ar or not br then return end
	face(f, target)
	local color = Config.Fighters[f.Name].Accent
	local size = move == "Purple" and 5 or (move == "Fuga" and 4 or 2)
	local orb = Instance.new("Part")
	orb.Shape = Enum.PartType.Ball
	orb.Material = Enum.Material.Neon
	orb.Color = color
	orb.Anchored = true
	orb.CanCollide = false
	orb.CanTouch = false
	orb.Size = Vector3.one * size
	orb.CFrame = ar.CFrame * CFrame.new(0, 1.5, -3)
	orb.Parent = workspace
	local origin = orb.Position
	local direction = (br.Position + Vector3.new(0, 1, 0) - origin).Unit
	local hit = false
	task.spawn(function()
		for _ = 1, 36 do
			if not orb.Parent or not alive(target) then break end
			local nextPos = orb.Position + direction * 3.2
			orb.CFrame = CFrame.lookAt(nextPos, nextPos + direction)
			if (br.Position - nextPos).Magnitude <= size + 3 then
				hit = true
				local damageValue = def.Damage
				if move == "Blue" then
					local tr = rootOf(target)
					if tr then tr.AssemblyLinearVelocity = (ar.Position - tr.Position).Unit * 48 end
				elseif move == "Red" then
					damage(f, target, damageValue, "heavy", 28)
				elseif move == "Purple" then
					damage(f, target, damageValue, "heavy", 38)
				elseif move == "Fuga" then
					damage(f, target, damageValue, "heavy", 26)
				else
					damage(f, target, damageValue, "slash", 13)
				end
				effect(nextPos, color, size * 1.7, 0.3)
				break
			end
			task.wait(0.035)
		end
		if orb.Parent then orb:Destroy() end
	end)
	Debris:AddItem(orb, 2)
end

local function activateDomain(f: any, target: any)
	if not canAct(f, Config.DomainCost, 18, "Domain") then return end
	f.DomainAt = now()
	effect((rootOf(f) :: BasePart).Position, Config.Fighters[f.Name].Color, 12, 0.65)
	if target.DomainAt > 0 and math.abs(f.DomainAt - target.DomainAt) <= Config.DomainWindow then
		clashState = {Ends = now() + 4, PlayerScore = 0, EnemyScore = 0, PlayerDomain = f, EnemyDomain = target}
		roundState = "Clash"
		if player then remote:FireClient(player, "ClashStart", "MASH SPACE / TAP CLASH") end
		return
	end
	f.DomainUntil = now() + Config.DomainDuration
end

local function action(f: any, target: any, actionName: string)
	if not alive(f) or not alive(target) then return end
	if actionName == "GuardDown" then
		f.Guarding = true
		f.ParryUntil = now() + 0.22
	elseif actionName == "GuardUp" then f.Guarding = false
	elseif actionName == "Dash" then
		if now() < f.DashReadyAt or now() < f.StunUntil then return end
		local ar, br = rootOf(f), rootOf(target)
		if not ar or not br then return end
		local direction = (ar.Position - br.Position).Unit
		ar.AssemblyLinearVelocity = direction * 72 + Vector3.new(0, 4, 0)
		f.InvulnerableUntil = now() + 0.24
		f.DashReadyAt = now() + 1.15
		f.Energy = math.min(Config.MaxEnergy, f.Energy + 2)
		effect(ar.Position, Config.Fighters[f.Name].Accent, 2.8, 0.2)
	elseif actionName == "Light" then melee(f, target, "Light")
	elseif actionName == "Blue" or actionName == "Red" or actionName == "Purple" or actionName == "Dismantle" or actionName == "Fuga" then projectile(f, target, actionName)
	elseif actionName == "Cleave" then melee(f, target, "Cleave")
	elseif actionName == "Domain" then activateDomain(f, target)
	elseif actionName == "ClashTap" and roundState == "Clash" and clashState then
		if f == clashState.PlayerDomain then clashState.PlayerScore += 1 end
	end
end

local function spawnRound(chosen: string)
	if not Config.Fighters[chosen] then return end
	for _, f in pairs(fighters) do if f.Model then f.Model:Destroy() end end
	fighters = {}
	local other = chosen == "Gojo" and "Sukuna" or "Gojo"
	local p = makeFighter(chosen, Vector3.new(-12, 4, 0), false)
	local cpu = makeFighter(other, Vector3.new(12, 4, 0), true)
	if not p or not cpu then
		if player then remote:FireClient(player, "Notice", "R15 SPAWN FAILED - CHECK SERVER OUTPUT") end
		return
	end
	controlled, opponent = p, cpu
	fighters.Player, fighters.Enemy = p, cpu
	roundState = "Fight"
	roundEndsAt = now() + Config.RoundSeconds
	clashState = nil
	if player then remote:FireClient(player, "RoundStart", p.Model, cpu.Model, chosen, other) end
	sendState()
end

local function aiStep()
	if roundState ~= "Fight" or not alive(opponent) or not alive(controlled) then return end
	if now() < aiThinkAt then return end
	aiThinkAt = now() + 0.42
	local f, target = opponent, controlled
	local ar, br = rootOf(f), rootOf(target)
	if not ar or not br or now() < f.StunUntil then return end
	local distance = (br.Position - ar.Position).Magnitude
	face(f, target)
	local hum = humanoidOf(f)
	if hum then hum:Move(distance > 8 and (br.Position - ar.Position).Unit or Vector3.zero, false) end
	if distance < 9 and math.random() < 0.55 then
		action(f, target, "Light")
	elseif distance < 12 and f.Name == "Sukuna" and math.random() < 0.35 then
		action(f, target, "Cleave")
	elseif distance > 10 and math.random() < 0.45 then
		action(f, target, f.Name == "Gojo" and (math.random() < 0.5 and "Blue" or "Red") or "Dismantle")
	end
	if f.Energy >= 65 and f.Health < 650 and f.DomainAt == 0 and math.random() < 0.08 then
		action(f, target, "Domain")
	end
end

remote.OnServerEvent:Connect(function(from: Player, command: string, value: any)
	if from ~= player then return end
	if command == "Select" and roundState ~= "Fight" and roundState ~= "Clash" then
		spawnRound(value == "Sukuna" and "Sukuna" or "Gojo")
	elseif command == "Action" and roundState == "Fight" then
		local allowed = {Light=true, Blue=true, Red=true, Purple=true, Dismantle=true, Cleave=true, Fuga=true, Domain=true, Dash=true, GuardDown=true, GuardUp=true}
		if allowed[value] then action(controlled, opponent, value) end
	elseif command == "ClashTap" and roundState == "Clash" then
		action(controlled, opponent, "ClashTap")
	elseif command == "Rematch" and roundState == "Result" then
		spawnRound(controlled and controlled.Name or "Gojo")
	end
end)

Players.PlayerAdded:Connect(function(p)
	if player then p:Kick("ANIME CLASH prototype supports one player per server.") return end
	player = p
	p.CharacterAdded:Connect(function(char)
		task.wait(1)
		if roundState == "Selection" and player then remote:FireClient(player, "ShowSelect") end
	end)
	remote:FireClient(p, "ShowSelect")
end)

RunService.Heartbeat:Connect(function()
	if roundState == "Fight" then
		if now() >= roundEndsAt then
			endRound(controlled.Health >= opponent.Health and controlled or opponent)
		else
			aiStep()
			-- Domain sure-hit: no manual hitbox required while the winning domain is active.
			for _, f in pairs({controlled, opponent}) do
				local target = f == controlled and opponent or controlled
				if f and f.DomainUntil > now() and now() - (f.LastDomainHit or 0) >= 1 then
					f.LastDomainHit = now()
					damage(f, target, 24, "heavy", 0)
				end
			end
		end
	elseif roundState == "Clash" and clashState and now() >= clashState.Ends then
		local winner = clashState.PlayerScore >= clashState.EnemyScore and clashState.PlayerDomain or clashState.EnemyDomain
		local loser = winner == clashState.PlayerDomain and clashState.EnemyDomain or clashState.PlayerDomain
		winner.DomainUntil = now() + Config.DomainDuration
		loser.DomainUntil = 0
		roundState = "Fight"
		effect((rootOf(winner) :: BasePart).Position, Config.Fighters[winner.Name].Accent, 24, 0.9)
		clashState = nil
		if player then remote:FireClient(player, "Notice", winner == controlled and "DOMAIN CLASH WON" or "DOMAIN CLASH LOST") end
	end
	if now() - lastHud > 0.12 then lastHud = now(); sendState() end
end)

Players.PlayerRemoving:Connect(function(p)
	if p == player then
		for _, f in pairs(fighters) do if f.Model then f.Model:Destroy() end end
		player, controlled, opponent = nil, nil, nil
		roundState = "Selection"
	end
end)
