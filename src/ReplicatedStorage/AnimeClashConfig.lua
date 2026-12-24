local Config = {}

Config.RoundSeconds = 180
Config.MaxHealth = 1000
Config.MaxEnergy = 100
Config.MaxPosture = 100
Config.DomainWindow = 2.25
Config.DomainDuration = 9
Config.DomainCost = 65

Config.Fighters = {
	Gojo = {
		DisplayName = "GOJO SATORU",
		Color = Color3.fromRGB(75, 190, 255),
		Accent = Color3.fromRGB(225, 245, 255),
		Infinity = true,
		Moves = {
			Blue = { Cost = 18, Cooldown = 6, Range = 34, Damage = 80 },
			Red = { Cost = 25, Cooldown = 8, Range = 24, Damage = 145 },
			Purple = { Cost = 55, Cooldown = 18, Range = 65, Damage = 300 },
		},
	},
	Sukuna = {
		DisplayName = "RYOMEN SUKUNA",
		Color = Color3.fromRGB(175, 45, 55),
		Accent = Color3.fromRGB(255, 155, 115),
		Infinity = false,
		Moves = {
			Dismantle = { Cost = 10, Cooldown = 2.2, Range = 55, Damage = 65 },
			Cleave = { Cost = 18, Cooldown = 4.5, Range = 10, Damage = 130 },
			Fuga = { Cost = 40, Cooldown = 13, Range = 60, Damage = 235 },
		},
	},
}

return Config
