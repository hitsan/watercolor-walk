{
  description = "watercolor-walk development environment";

  inputs = {
    nixpkgs.url = "github:nixos/nixpkgs/nixos-unstable";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs = { self, nixpkgs, flake-utils }:
    flake-utils.lib.eachDefaultSystem (system:
      let
        pkgs = nixpkgs.legacyPackages.${system};
        python = pkgs.python3.withPackages (p: [ p.numpy p.pillow p.pytest ]);
        # nixpkgsにないので、版を固定してuvxで動かす
        colab = pkgs.writeShellScriptBin "colab" ''
          # PyPIのpyzmqがlibstdc++を必要とする
          export LD_LIBRARY_PATH=${pkgs.stdenv.cc.cc.lib}/lib''${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}
          exec ${pkgs.uv}/bin/uvx --python ${pkgs.python3}/bin/python3 \
            --from google-colab-cli==0.8.1 colab "$@"
        '';
      in
      {
        devShells.default = pkgs.mkShell {
          packages = [ python colab pkgs.nodejs ];
        };
      }
    );
}
