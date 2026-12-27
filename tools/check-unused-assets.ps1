$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$assetRoot = Join-Path $root 'image\icone tablette'

$required = @{
    actions = @(
        'arret-gardien', 'blessure', 'but-adverse', 'but', 'carton-blanc',
        'carton-jaune', 'carton-rouge', 'entree', 'faute', 'passe-decisive',
        'perte-balle', 'recuperation', 'remplacement', 'sortie', 'tir-cadre'
    )
    decorations = @('chronometre', 'mouvement', 'terrain')
}

$errors = [System.Collections.Generic.List[string]]::new()
$localOnlyDecorations = @('ballon-eclat', 'bouclier', 'drapeau', 'etoile', 'fleche', 'sifflet', 'vitesse')

foreach ($folder in $required.Keys) {
    $path = Join-Path $assetRoot $folder
    if (-not (Test-Path -LiteralPath $path -PathType Container)) {
        $errors.Add("Dossier absent : $path")
        continue
    }

    $actual = @(Get-ChildItem -LiteralPath $path -File -Filter '*.png' | ForEach-Object { $_.BaseName })
    $expected = @($required[$folder])
    $missing = @($expected | Where-Object { $_ -notin $actual })
    $unexpected = @($actual | Where-Object {
        $_ -notin $expected -and -not ($folder -eq 'decorations' -and $_ -in $localOnlyDecorations)
    })

    foreach ($name in $missing) { $errors.Add("Icône requise absente : $folder\$name.png") }
    foreach ($name in $unexpected) { $errors.Add("Ressource non autorisée : $folder\$name.png") }
}

$forbidden = @(
    'image/icone tablette/planche-styles-actions.png',
    'image/icone tablette/planche-styles-actions-v2.png',
    'image/icone tablette/decorations/ballon-eclat.png',
    'image/icone tablette/decorations/bouclier.png',
    'image/icone tablette/decorations/drapeau.png',
    'image/icone tablette/decorations/etoile.png',
    'image/icone tablette/decorations/fleche.png',
    'image/icone tablette/decorations/sifflet.png',
    'image/icone tablette/decorations/vitesse.png'
)
$tracked = @(git -C $root ls-files -- $forbidden)
foreach ($file in $tracked) { $errors.Add("Ressource de travail encore suivie par Git : $file") }

if ($errors.Count -gt 0) {
    $errors | ForEach-Object { Write-Error $_ }
    exit 1
}

Write-Output 'Contrôle des ressources graphiques réussi : aucune maquette ou icône inattendue.'
