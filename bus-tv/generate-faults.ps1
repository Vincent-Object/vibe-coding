param([string]$Only='')
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
$voice=New-Object System.Speech.Synthesis.SpeechSynthesizer
$voice.SelectVoice('Microsoft Huihui Desktop')
$voice.Rate=1
foreach($item in @{'motor'='车辆故障，电机过热。';'tyre'='车辆故障，轮胎漏气。';'engine'='车辆故障，发动机过热。';'brake'='车辆故障，刹车过热。'}.GetEnumerator()){
 if($Only -and $item.Key -ne $Only){continue}
 $voice.SetOutputToWaveFile((Join-Path $PSScriptRoot ('..\bus\fault-'+$item.Key+'.wav')))
 $voice.Speak($item.Value)
 $voice.SetOutputToNull()
}
$voice.Dispose()
