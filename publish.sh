#!/usr/bin/bash

tag=flm-prod
repo="lexifuzzpup/boxel-mod-manager"
version=$1
version="${version:=latest}"

docker build -t $tag -f ./Dockerfile.prod .

docker tag $tag "${repo}:${version}"
docker push "${repo}:${version}"