param([string[]]$Only=@())
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
$voice=New-Object System.Speech.Synthesis.SpeechSynthesizer
$voice.SelectVoice('Microsoft Huihui Desktop')
$voice.Rate=2
$dir=Join-Path $PSScriptRoot 'voice'
$clips=Get-Content (Join-Path $dir 'manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json
foreach($entry in $clips.PSObject.Properties){
 if($entry.Value.passenger -or ($Only -and $entry.Value.name -notin $Only)){continue}
 $voice.SetOutputToWaveFile((Join-Path $dir $entry.Value.name))
 $voice.Speak($entry.Value.text)
 $voice.SetOutputToNull()
}
$voice.Dispose()
