--!strict
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")
local player = Players.LocalPlayer
local remote = ReplicatedStorage:WaitForChild("AnimeClashRemote") :: RemoteEvent

local gui = Instance.new("ScreenGui")
gui.Name = "AnimeClashHUD"
gui.ResetOnSpawn = false
gui.IgnoreGuiInset = true
gui.Parent = player:WaitForChild("PlayerGui")

local function label(parent: Instance, text: string, size: UDim2, pos: UDim2, color: Color3, textSize: number)
	local l = Instance.new("TextLabel")
	l.BackgroundTransparency = 0.25
	l.BackgroundColor3 = Color3.fromRGB(12, 15, 24)
	l.BorderSizePixel = 0
	l.Text = text
	l.TextColor3 = color
	l.Font = Enum.Font.GothamBold
	l.TextSize = textSize
	l.Size = size
	l.Position = pos
	l.Parent = parent
	return l
end

local title = label(gui, "ANIME CLASH  •  GOJO VS SUKUNA", UDim2.fromOffset(430, 38), UDim2.new(0.5, -215, 0, 14), Color3.new(1,1,1), 19)
local status = label(gui, "SELECT YOUR FIGHTER", UDim2.fromOffset(300, 32), UDim2.new(0.5, -150, 0, 58), Color3.fromRGB(255,220,150), 15)
local function makeBar(name: string, pos: UDim2, color: Color3)
	local frame = Instance.new("Frame")
	frame.Size = UDim2.fromOffset(300, 20)
	frame.Position = pos
	frame.BackgroundColor3 = Color3.fromRGB(45, 48, 58)
	frame.BorderSizePixel = 0
	frame.Parent = gui
	local fill = Instance.new("Frame")
	fill.Name = "Fill"
	fill.Size = UDim2.fromScale(1,1)
	fill.BackgroundColor3 = color
	fill.BorderSizePixel = 0
	fill.Parent = frame
	local caption = label(gui, name, UDim2.fromOffset(300, 22), pos - UDim2.fromOffset(0,24), Color3.new(1,1,1), 13)
	caption.BackgroundTransparency = 1
	return frame
end
local pHealth = makeBar("YOU  •  HP", UDim2.new(0, 20, 0, 112), Color3.fromRGB(65,220,135))
local pEnergy = makeBar("CURSED ENERGY", UDim2.new(0, 20, 0, 164), Color3.fromRGB(70,175,255))
local pPosture = makeBar("POSTURE", UDim2.new(0, 20, 0, 216), Color3.fromRGB(255,185,65))
local eHealth = makeBar("RIVAL  •  HP", UDim2.new(1, -320, 0, 112), Color3.fromRGB(235,75,85))
local eEnergy = makeBar("RIVAL ENERGY", UDim2.new(1, -320, 0, 164), Color3.fromRGB(160,105,255))
local timer = label(gui, "180", UDim2.fromOffset(90, 36), UDim2.new(0.5, -45, 0, 98), Color3.new(1,1,1), 22)
local notice = label(gui, "", UDim2.fromOffset(360, 42), UDim2.new(0.5, -180, 0.34, 0), Color3.fromRGB(255,230,150), 20)
notice.BackgroundTransparency = 1

local selectFrame = Instance.new("Frame")
selectFrame.Size = UDim2.fromOffset(390, 180)
selectFrame.Position = UDim2.new(0.5, -195, 0.5, -90)
selectFrame.BackgroundColor3 = Color3.fromRGB(12, 15, 25)
selectFrame.BackgroundTransparency = 0.08
selectFrame.Parent = gui
local function button(parent: Instance, text: string, pos: UDim2, size: UDim2, callback: () -> ())
	local b = Instance.new("TextButton")
	b.Text = text
	b.Font = Enum.Font.GothamBold
	b.TextSize = 18
	b.TextColor3 = Color3.new(1,1,1)
	b.BackgroundColor3 = Color3.fromRGB(35, 65, 95)
	b.Size = size
	b.Position = pos
	b.Parent = parent
	b.Activated:Connect(callback)
	return b
end
label(selectFrame, "CHOOSE YOUR SORCERER", UDim2.new(1,0,0,42), UDim2.new(), Color3.new(1,1,1), 18)
button(selectFrame, "GOJO SATORU", UDim2.new(0,15,0,65), UDim2.new(0.5,-22,0,78), function()
	selectFrame.Visible = false
	remote:FireServer("Select", "Gojo")
end)
button(selectFrame, "RYOMEN SUKUNA", UDim2.new(0.5,7,0,65), UDim2.new(0.5,-22,0,78), function()
	selectFrame.Visible = false
	remote:FireServer("Select", "Sukuna")
end)

local resultFrame = Instance.new("Frame")
resultFrame.Size = UDim2.fromOffset(330, 150)
resultFrame.Position = UDim2.new(0.5,-165,0.5,-75)
resultFrame.BackgroundColor3 = Color3.fromRGB(10,12,20)
resultFrame.Visible = false
resultFrame.Parent = gui
local resultText = label(resultFrame, "VICTORY", UDim2.new(1,0,0,58), UDim2.new(), Color3.new(1,1,1), 28)
button(resultFrame, "REMATCH", UDim2.new(0.15,0,0,78), UDim2.new(0.7,0,0,52), function()
	resultFrame.Visible = false
	remote:FireServer("Rematch")
end)

local function send(action: string) remote:FireServer("Action", action) end
local controls = {
	{"M1  •  LIGHT", "Light"}, {"Q  •  BLUE / DISMANTLE", "Skill1"},
	{"E  •  RED / CLEAVE", "Skill2"}, {"R  •  PURPLE / FŪGA", "Skill3"},
	{"F  •  DOMAIN", "Domain"}, {"G  •  GUARD / PARRY", "Guard"},
	{"SPACE  •  DASH / CLASH", "Dash"},
}
local mobile = Instance.new("Frame")
mobile.Size = UDim2.fromOffset(230, 220)
mobile.Position = UDim2.new(1,-245,1,-238)
mobile.BackgroundTransparency = 1
mobile.Parent = gui
local function mapAction(key: string)
	if key == "Skill1" then return currentFighter == "Gojo" and "Blue" or "Dismantle" end
	if key == "Skill2" then return currentFighter == "Gojo" and "Red" or "Cleave" end
	if key == "Skill3" then return currentFighter == "Gojo" and "Purple" or "Fuga" end
	return key
end
local currentFighter = "Gojo"
for i, item in ipairs(controls) do
	local row, actionName = item[1], item[2]
	local x = ((i-1)%2)*116
	local y = math.floor((i-1)/2)*55
	local b = button(mobile, row, UDim2.fromOffset(x,y), UDim2.fromOffset(110,48), function()
		if actionName == "Guard" then send("GuardDown"); task.delay(0.2, function() send("GuardUp") end)
		elseif actionName == "Dash" then send("Dash")
		else send(mapAction(actionName)) end
	end)
	b.TextSize = 10
end

UserInputService.InputBegan:Connect(function(input, processed)
	if processed then return end
	if input.UserInputType == Enum.UserInputType.MouseButton1 then send("Light") end
	if input.KeyCode == Enum.KeyCode.Q then send(mapAction("Skill1")) end
	if input.KeyCode == Enum.KeyCode.E then send(mapAction("Skill2")) end
	if input.KeyCode == Enum.KeyCode.R then send(mapAction("Skill3")) end
	if input.KeyCode == Enum.KeyCode.F then send("Domain") end
	if input.KeyCode == Enum.KeyCode.G then send("GuardDown") end
	if input.KeyCode == Enum.KeyCode.Space then
		if status.Text == "DOMAIN CLASH! MASH SPACE" then remote:FireServer("ClashTap") else send("Dash") end
	end
end)
UserInputService.InputEnded:Connect(function(input)
	if input.KeyCode == Enum.KeyCode.G then send("GuardUp") end
end)

local function setBar(frame: Frame, value: number, maximum: number)
	local fill = frame:FindFirstChild("Fill") :: Frame
	fill.Size = UDim2.fromScale(math.clamp(value / maximum, 0, 1), 1)
end

remote.OnClientEvent:Connect(function(kind: string, a: any, b: any, c: any, d: any)
	if kind == "ShowSelect" then selectFrame.Visible = true
	elseif kind == "RoundStart" then
		local playerModel, enemyModel, chosen = a, b, c
		currentFighter = chosen
		local hum = playerModel and playerModel:FindFirstChildOfClass("Humanoid")
		local camera = workspace.CurrentCamera
		if hum and camera then camera.CameraType = Enum.CameraType.Custom; camera.CameraSubject = hum end
		status.Text = chosen .. "  VS  " .. tostring(d)
		notice.Text = "FIGHT!"
		task.delay(1.5, function() notice.Text = "" end)
	elseif kind == "HUD" then
		local data = a
		if data.Player then
			setBar(pHealth, data.Player.Health, 1000)
			setBar(pEnergy, data.Player.Energy, 100)
			setBar(pPosture, data.Player.Posture, 100)
		end
		if data.Enemy then
			setBar(eHealth, data.Enemy.Health, 1000)
			setBar(eEnergy, data.Enemy.Energy, 100)
		end
		timer.Text = tostring(data.Time)
		if data.State == "Clash" then status.Text = "DOMAIN CLASH! MASH SPACE" end
	elseif kind == "Notice" then
		notice.Text = tostring(a)
		task.delay(1.1, function() if notice.Text == tostring(a) then notice.Text = "" end end)
	elseif kind == "ClashStart" then
		status.Text = "DOMAIN CLASH! MASH SPACE"
		notice.Text = tostring(a)
	elseif kind == "Result" then
		resultText.Text = tostring(a)
		resultFrame.Visible = true
	end
end)
